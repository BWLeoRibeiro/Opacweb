import assert from "node:assert/strict";
import fs from "node:fs";
import { mock, test } from "node:test";
import { loadTypeScript } from "./helpers/load-typescript.mjs";

const web3formsSource = new URL("../lib/web3forms.ts", import.meta.url);
const cartPageSource = new URL("../app/cart/page.tsx", import.meta.url);
const shopifyConstantsSource = new URL("../lib/shopify/constants.ts", import.meta.url);

test("submitWeb3Form rejects missing access keys without calling fetch", async () => {
  const { submitWeb3Form } = loadTypeScript(web3formsSource, { env: {} });
  const fetchImpl = mock.fn();
  const formData = new FormData();
  formData.append("email", "test@example.com");

  await assert.rejects(
    () =>
      submitWeb3Form(formData, {
        accessKey: "   ",
        fallbackErrorMessage: "Form submission failed",
        fetchImpl,
      }),
    /Form service is currently unavailable/
  );
  assert.equal(fetchImpl.mock.callCount(), 0);
});

test("submitWeb3Form surfaces a readable error on HTML/non-JSON responses such as Cloudflare 403", async () => {
  const { submitWeb3Form } = loadTypeScript(web3formsSource);
  const fetchImpl = mock.fn(async () =>
    new Response("<!DOCTYPE html><html><body>Just a moment...</body></html>", {
      status: 403,
      headers: { "content-type": "text/html; charset=UTF-8" },
    })
  );
  const formData = new FormData();
  formData.append("email", "test@example.com");

  await assert.rejects(
    () =>
      submitWeb3Form(formData, {
        accessKey: "synthetic-key",
        fallbackErrorMessage: "Form submission failed",
        fetchImpl,
      }),
    /Form submission failed \(status 403\)/
  );
  assert.equal(fetchImpl.mock.callCount(), 1);
  assert.equal(formData.get("access_key"), "synthetic-key");
});

test("submitWeb3Form resolves on HTTP 200 JSON success and rejects on JSON error message", async () => {
  const { submitWeb3Form } = loadTypeScript(web3formsSource);
  const okFetch = mock.fn(async () =>
    new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })
  );
  await submitWeb3Form(new FormData(), {
    accessKey: "synthetic-key",
    fallbackErrorMessage: "Form submission failed",
    fetchImpl: okFetch,
  });

  const failFetch = mock.fn(async () =>
    new Response(JSON.stringify({ success: false, message: "Rate limit exceeded" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    })
  );
  await assert.rejects(
    () =>
      submitWeb3Form(new FormData(), {
        accessKey: "synthetic-key",
        fallbackErrorMessage: "Form submission failed",
        fetchImpl: failFetch,
      }),
    /Rate limit exceeded/
  );
});

test("forms contain no hardcoded Web3Forms fallback UUID", () => {
  for (const rel of ["../components/Form.tsx", "../components/NewsletterForm.tsx"]) {
    const source = fs.readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.equal(source.includes("2742f926-c113-498e-bfef-000d677b29c8"), false);
  }
});

test("CartPage redirects to /shop when shop is disabled and renders when enabled", () => {
  const redirectSignal = new Error("Fixture redirect");
  const redirect = mock.fn(() => {
    throw redirectSignal;
  });
  const CartPageClient = () => null;

  const disabled = loadTypeScript(cartPageSource, {
    dependencies: {
      "next/navigation": { redirect },
      "@/lib/constants": { isShopEnabled: () => false },
      "@/components/commerce/CartPageClient": { CartPageClient },
    },
    allowImports: ["react/jsx-runtime"],
  });
  assert.throws(() => disabled.default(), (err) => err === redirectSignal);
  assert.deepEqual([...redirect.mock.calls[0].arguments], ["/shop"]);

  const enabledRedirect = mock.fn();
  const enabled = loadTypeScript(cartPageSource, {
    dependencies: {
      "next/navigation": { redirect: enabledRedirect },
      "@/lib/constants": { isShopEnabled: () => true },
      "@/components/commerce/CartPageClient": { CartPageClient },
    },
    allowImports: ["react/jsx-runtime"],
  });
  const element = enabled.default();
  assert.equal(enabledRedirect.mock.callCount(), 0);
  assert.equal(element.type, "section");
});

test("Shopify API version default is supported by the installed Storefront API client", async () => {
  const { SHOPIFY_API_VERSION } = loadTypeScript(shopifyConstantsSource, { env: {} });
  assert.equal(SHOPIFY_API_VERSION, "2026-10");

  const { createStorefrontApiClient } = await import("@shopify/storefront-api-client");
  const client = createStorefrontApiClient({
    storeDomain: "synthetic-store.myshopify.com",
    apiVersion: SHOPIFY_API_VERSION,
    publicAccessToken: "synthetic-token",
  });
  assert.equal(client.config.apiVersion, "2026-10");
});

test("scripts/test-shopify.mjs masks credentials completely and uses 2026-10 default", () => {
  const scriptPath = new URL("../scripts/test-shopify.mjs", import.meta.url);
  assert.equal(fs.existsSync(new URL("../scripts/test-shopify.js", import.meta.url)), false);
  const source = fs.readFileSync(scriptPath, "utf8");
  assert.equal(source.includes("substring("), false);
  assert.equal(source.includes('"[set]"'), true);
  assert.equal(source.includes('"2026-10"'), true);
});
