import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isShopEnabled } from "@/lib/constants";
import { getCart, updateCartLines, removeFromCart } from "@/lib/shopify/index";
import { addItemToCart } from "@/lib/shopify/cart-operations";
import { CART_COOKIE, getCartCookieOptions } from "@/lib/shopify/constants";

function shopUnavailableResponse() {
  return NextResponse.json({ error: "Shop is currently unavailable" }, { status: 503 });
}

function isValidQuantity(value: unknown, min: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= 100;
}

async function parseJsonBody(request: NextRequest): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

// GET - Retrieve cart
export async function GET() {
  if (!isShopEnabled()) {
    return shopUnavailableResponse();
  }

  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get(CART_COOKIE)?.value;

    if (!cartId) {
      return NextResponse.json({ cart: null });
    }

    const cart = await getCart(cartId);

    if (!cart) {
      // Clear invalid cart cookie
      cookieStore.delete(CART_COOKIE);
      return NextResponse.json({ cart: null });
    }

    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Error fetching cart:", error);
    return NextResponse.json({ error: "Failed to fetch cart" }, { status: 500 });
  }
}

// POST - Create cart or add item to existing cart
export async function POST(request: NextRequest) {
  if (!isShopEnabled()) {
    return shopUnavailableResponse();
  }

  try {
    const parsed = await parseJsonBody(request);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const { variantId, quantity = 1, cartId } = parsed.data;
    const cookieStore = await cookies();

    if (typeof variantId !== "string" || !variantId.trim()) {
      return NextResponse.json({ error: "variantId is required" }, { status: 400 });
    }

    if (!isValidQuantity(quantity, 1)) {
      return NextResponse.json({ error: "quantity must be an integer between 1 and 100" }, { status: 400 });
    }

    const explicitCartId = typeof cartId === "string" && cartId.trim() ? cartId : undefined;
    const existingCartId = explicitCartId || cookieStore.get(CART_COOKIE)?.value;
    const cart = await addItemToCart(existingCartId, variantId, quantity);

    // Set cart cookie
    cookieStore.set(CART_COOKIE, cart.id, getCartCookieOptions());

    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Error creating/updating cart:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update cart" },
      { status: 500 }
    );
  }
}

// PUT - Update cart lines (quantities)
export async function PUT(request: NextRequest) {
  if (!isShopEnabled()) {
    return shopUnavailableResponse();
  }

  try {
    const parsed = await parseJsonBody(request);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const { updates, cartId } = parsed.data;
    const cookieStore = await cookies();

    if (!updates || !Array.isArray(updates)) {
      return NextResponse.json({ error: "updates array is required" }, { status: 400 });
    }

    for (const entry of updates) {
      if (
        typeof entry !== "object" ||
        entry === null ||
        typeof (entry as { id?: unknown }).id !== "string" ||
        !(entry as { id: string }).id.trim() ||
        !isValidQuantity((entry as { quantity?: unknown }).quantity, 0)
      ) {
        return NextResponse.json(
          { error: "Each update must include an id and an integer quantity between 0 and 100" },
          { status: 400 }
        );
      }
    }

    const explicitCartId = typeof cartId === "string" && cartId.trim() ? cartId : undefined;
    const existingCartId = explicitCartId || cookieStore.get(CART_COOKIE)?.value;

    if (!existingCartId) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    const cart = await updateCartLines(
      existingCartId,
      updates as Array<{ id: string; quantity: number }>
    );

    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Error updating cart:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update cart" },
      { status: 500 }
    );
  }
}

// DELETE - Remove items from cart
export async function DELETE(request: NextRequest) {
  if (!isShopEnabled()) {
    return shopUnavailableResponse();
  }

  try {
    const { searchParams } = new URL(request.url);
    const lineIds = (searchParams.get("lineIds")?.split(",") || [])
      .map((id) => id.trim())
      .filter(Boolean);
    const cookieStore = await cookies();

    if (lineIds.length === 0) {
      return NextResponse.json({ error: "lineIds are required" }, { status: 400 });
    }

    const cartId = cookieStore.get(CART_COOKIE)?.value;

    if (!cartId) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    const cart = await removeFromCart(cartId, lineIds);

    // If cart is empty, remove the cookie
    if (cart.totalQuantity === 0) {
      cookieStore.delete(CART_COOKIE);
    }

    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Error removing from cart:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to remove from cart" },
      { status: 500 }
    );
  }
}
