import { Metadata } from "next";
import { redirect } from "next/navigation";
import { CartPageClient } from "@/components/commerce/CartPageClient";
import { isShopEnabled } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Cart | Opac Shop",
  description: "Review your shopping cart items",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CartPage() {
  if (!isShopEnabled()) {
    redirect("/shop");
  }

  return (
    <section className="bg-black text-white min-h-[calc(100vh-6rem)]">
      <CartPageClient />
    </section>
  );
}
