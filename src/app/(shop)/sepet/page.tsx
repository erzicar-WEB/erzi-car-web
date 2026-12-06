import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Sepet", robots: { index: false } };

export default async function CartPage() {
  const { contact } = await getSettings();
  return (
    <div className="container-x">
      <CartView whatsapp={contact.whatsapp} />
    </div>
  );
}
