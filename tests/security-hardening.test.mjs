import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mock, test } from "node:test";
import { loadTypeScript } from "./helpers/load-typescript.mjs";

const sanitizeSource = new URL("../lib/sanitize-html.ts", import.meta.url);
const nextConfigSource = new URL("../next.config.ts", import.meta.url);
const shopifyWebhookSource = new URL("../app/api/shopify-webhook/route.ts", import.meta.url);
const productsApiSource = new URL("../app/api/products/route.ts", import.meta.url);
const cartApiSource = new URL("../app/api/cart/route.ts", import.meta.url);

test("sanitizeHtml strips scripts, iframes, event handlers, and javascript URIs while preserving safe formatting", () => {
  const { sanitizeHtml } = loadTypeScript(sanitizeSource);

  const dirty =
    '<p onclick="alert(1)">Hello <strong>Opac</strong></p>' +
    '<script>alert("xss")</script>' +
    '<iframe src="https://evil.example"></iframe>' +
    '<img src="x" onerror="alert(2)">' +
    '<a href="javascript:alert(3)" target="_blank">Bad Link</a>' +
    '<a href="&#x6a;avascript:alert(4)">Encoded Bad</a>' +
    '<a href="https://opacweb.pt/shop" target="_blank" onclick="evil()">Good Link</a>';

  const clean = sanitizeHtml(dirty);
  assert.equal(clean.includes("<script"), false);
  assert.equal(clean.includes("alert("), false);
  assert.equal(clean.includes("<iframe"), false);
  assert.equal(clean.includes("<img"), false);
  assert.equal(clean.includes("onerror"), false);
  assert.equal(clean.includes("onclick"), false);
  assert.equal(clean.includes("javascript:"), false);
  assert.equal(clean.includes("<p>Hello <strong>Opac</strong></p>"), true);
  assert.equal(
    clean.includes('<a href="https://opacweb.pt/shop" target="_blank" rel="noopener noreferrer">Good Link</a>'),
    true
  );
});

test("next.config.ts configures standard HTTP security headers for all routes", async () => {
  const { default: nextConfig } = loadTypeScript(nextConfigSource);
  assert.equal(typeof nextConfig.headers, "function");
  const rules = await nextConfig.headers();
  assert.ok(Array.isArray(rules) && rules.length >= 1);
  const globalRule = rules.find((rule) => rule.source === "/(.*)");
  assert.ok(globalRule, "Expected global header rule for /(.*)");

  const map = new Map(globalRule.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.equal(map.get("x-content-type-options"), "nosniff");
  assert.equal(map.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(map.get("x-frame-options"), "SAMEORIGIN");
  assert.ok(map.get("permissions-policy")?.includes("camera=()"));
  assert.ok(map.get("strict-transport-security")?.includes("max-age="));
});

test("Shopify webhook rejects malformed JSON with 400, ignores unsafe handles, and does not expose secret status on GET", async () => {
  const secret = "synthetic-shopify-hardening-secret";
  const cache = { revalidateTag: mock.fn(), revalidatePath: mock.fn() };
  const route = loadTypeScript(shopifyWebhookSource, {
    dependencies: { "next/cache": cache },
    allowImports: ["next/server", "node:crypto"],
    env: { NODE_ENV: "production", SHOPIFY_WEBHOOK_SECRET: secret },
    logger: { debug: mock.fn(), warn: mock.fn(), error: mock.fn() },
  });

  const sign = (raw) => createHmac("sha256", secret).update(raw, "utf8").digest("base64");

  const badJson = "{not-valid-json";
  const badRes = await route.POST(
    new Request("https://website.example.test/api/shopify-webhook", {
      method: "POST",
      headers: {
        "x-shopify-topic": "products/update",
        "x-shopify-hmac-sha256": sign(badJson),
      },
      body: badJson,
    })
  );
  assert.equal(badRes.status, 400);
  assert.equal(cache.revalidateTag.mock.callCount(), 0);

  const traversalBody = JSON.stringify({ handle: "../admin" });
  const traversalRes = await route.POST(
    new Request("https://website.example.test/api/shopify-webhook", {
      method: "POST",
      headers: {
        "x-shopify-topic": "products/update",
        "x-shopify-hmac-sha256": sign(traversalBody),
      },
      body: traversalBody,
    })
  );
  assert.equal(traversalRes.status, 200);
  assert.deepEqual(
    cache.revalidatePath.mock.calls.map((c) => [...c.arguments]),
    [["/shop"]]
  );

  const getRes = await route.GET();
  const getBody = await getRes.json();
  assert.equal(getRes.status, 200);
  assert.equal("configured" in getBody, false);
  assert.equal("warning" in getBody, false);
});

test("products API clamps excessive or invalid first query parameters safely", async () => {
  const page = { products: [], pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null } };
  const getProducts = mock.fn(async () => page);
  const route = loadTypeScript(productsApiSource, {
    dependencies: {
      "@/lib/constants": { isShopEnabled: () => true },
      "@/lib/shopify/index": { getProducts, getProductByHandle: mock.fn() },
    },
    allowImports: ["next/server"],
    logger: { error: mock.fn() },
  });

  await route.GET(new Request("https://website.example.test/api/products?first=999999"));
  await route.GET(new Request("https://website.example.test/api/products?first=abc"));
  await route.GET(new Request("https://website.example.test/api/products?first=-5"));

  assert.deepEqual(
    getProducts.mock.calls.map((c) => c.arguments[0]),
    [100, 20, 20]
  );
});

test("cart API rejects malformed JSON, out-of-range quantities, and blank lineIds with 400", async () => {
  const cookieStore = { get: mock.fn(() => ({ value: "synthetic-cart" })), set: mock.fn(), delete: mock.fn() };
  const provider = {
    addToCart: mock.fn(),
    getCart: mock.fn(),
    createCart: mock.fn(),
    updateCartLines: mock.fn(),
    removeFromCart: mock.fn(),
  };
  const route = loadTypeScript(cartApiSource, {
    dependencies: {
      "next/headers": { cookies: async () => cookieStore },
      "@/lib/constants": { isShopEnabled: () => true },
      "@/lib/shopify/index": provider,
      "@/lib/shopify/cart-operations": { addItemToCart: mock.fn() },
      "@/lib/shopify/constants": loadTypeScript(new URL("../lib/shopify/constants.ts", import.meta.url), { env: { NODE_ENV: "production" } }),
    },
    allowImports: ["next/server"],
    logger: { error: mock.fn() },
  });

  const malformed = await route.POST(
    new Request("https://website.example.test/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad-json",
    })
  );
  assert.equal(malformed.status, 400);

  const badQty = await route.POST(
    new Request("https://website.example.test/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ variantId: "v1", quantity: 9999 }),
    })
  );
  assert.equal(badQty.status, 400);

  const badUpdate = await route.PUT(
    new Request("https://website.example.test/api/cart", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ updates: [{ id: "line-1", quantity: -1 }] }),
    })
  );
  assert.equal(badUpdate.status, 400);

  const emptyLines = await route.DELETE(
    new Request("https://website.example.test/api/cart?lineIds=,,,")
  );
  assert.equal(emptyLines.status, 400);

  for (const method of Object.values(provider)) {
    assert.equal(method.mock.callCount(), 0);
  }
});
