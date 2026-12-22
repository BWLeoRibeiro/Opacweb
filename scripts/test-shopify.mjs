#!/usr/bin/env node

/**
 * Quick test script to verify Shopify configuration
 * Run with: node scripts/test-shopify.mjs
 */

import fs from "node:fs";
import path from "node:path";

const DEFAULT_API_VERSION = "2026-10";

console.log("Checking Shopify Configuration...\n");

const envPath = path.join(process.cwd(), ".env.local");
if (!fs.existsSync(envPath)) {
  console.log("ERROR: .env.local file not found");
  console.log("   Create it with your Shopify credentials\n");
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, "utf8");
const envVars = {};

for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith("#")) {
    const [key, ...valueParts] = trimmed.split("=");
    if (key && valueParts.length > 0) {
      envVars[key.trim()] = valueParts.join("=").trim();
    }
  }
}

const required = [
  "NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN",
  "NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN",
  "NEXT_PUBLIC_SHOP_ENABLED",
];

let allPresent = true;

for (const varName of required) {
  const value = envVars[varName];
  if (!value || value === "" || value.includes("your-")) {
    console.log(`MISSING: ${varName}`);
    allPresent = false;
  } else {
    const isSensitive = varName.includes("TOKEN") || varName.includes("SECRET");
    const displayValue = isSensitive ? "[set]" : value;
    console.log(`OK: ${varName}: ${displayValue}`);
  }
}

console.log("");

if (!allPresent) {
  console.log("Missing required configuration variables");
  console.log("Add them to .env.local:\n");
  console.log("  NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN=your-store.myshopify.com");
  console.log("  NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN=your-access-token");
  console.log("  NEXT_PUBLIC_SHOP_ENABLED=true\n");
  process.exit(1);
}

const domain = envVars.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const token = envVars.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const apiVersion = envVars.NEXT_PUBLIC_SHOPIFY_STOREFRONT_API_VERSION || DEFAULT_API_VERSION;

console.log(`Testing Shopify API connection (version ${apiVersion})...\n`);

const testUrl = `https://${domain}/api/${apiVersion}/graphql.json`;

try {
  const response = await fetch(testUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": token,
    },
    body: JSON.stringify({
      query: "{ shop { name } }",
    }),
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok || !contentType.toLowerCase().includes("application/json")) {
    console.log(`ERROR: Shopify API returned HTTP ${response.status} (${contentType || "non-JSON"})`);
    console.log("   Verify that your store is active and the API version is supported\n");
    process.exitCode = 1;
  } else {
    const data = await response.json();
    if (data?.data?.shop) {
      console.log(`OK: Connected to Shopify store: ${data.data.shop.name}`);
      console.log(`   Store domain: ${domain}\n`);
    } else if (Array.isArray(data?.errors) && data.errors.length > 0) {
      console.log("ERROR: API Error:", data.errors[0]?.message || "Unknown error");
      console.log("   Check your Storefront API access token\n");
      process.exitCode = 1;
    } else {
      console.log("WARN: Unexpected response from Shopify API\n");
      process.exitCode = 1;
    }
  }
} catch (err) {
  console.log("ERROR: Connection failed:", err instanceof Error ? err.message : String(err));
  console.log("   Check your network connection and store domain\n");
  process.exitCode = 1;
}
