import { NextRequest, NextResponse } from "next/server";
import { isShopEnabled } from "@/lib/constants";
import { getProducts, getProductByHandle } from "@/lib/shopify/index";

// GET - Fetch products or single product by handle
export async function GET(request: NextRequest) {
  if (!isShopEnabled()) {
    return NextResponse.json({ error: "Shop is currently unavailable" }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const handle = searchParams.get("handle")?.trim() || null;
    const rawFirst = searchParams.get("first");
    const parsedFirst = rawFirst === null ? 20 : Number.parseInt(rawFirst, 10);
    const first = Number.isInteger(parsedFirst) && parsedFirst > 0 ? Math.min(parsedFirst, 100) : 20;
    const after = searchParams.get("after") || undefined;

    if (handle) {
      // Get single product by handle
      const product = await getProductByHandle(handle);

      if (!product) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }

      return NextResponse.json({ product });
    }

    // Get products list
    const result = await getProducts(first, after);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch products" },
      { status: 500 }
    );
  }
}
