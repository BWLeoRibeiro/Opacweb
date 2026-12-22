// Supported versions: 2026-01, 2026-04, 2026-07, 2026-10, 2027-01, unstable
// Using 2026-10 as the latest stable release supported by @shopify/storefront-api-client
export const SHOPIFY_API_VERSION = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_API_VERSION || "2026-10";
export const SHOPIFY_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
export const SHOPIFY_ACCESS_TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;

export const CART_COOKIE = "cart_id";
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 2;

export function getCartCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: CART_COOKIE_MAX_AGE,
    path: "/",
  };
}

export function isShopifyConfigured(): boolean {
  return !!(SHOPIFY_DOMAIN && SHOPIFY_ACCESS_TOKEN);
}
