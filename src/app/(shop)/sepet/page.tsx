import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { getSettings } from "@/lib/data";
import { mapsUrl } from "@/lib/pricing";
import { SITE_URL } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Sepet", robots: { index: false } };

export default async function CartPage() {
  const { contact } = await getSettings();
  return (
    <div className="container-x">
      <CartView whatsapp={contact.whatsapp} siteUrl={SITE_URL} pickup={{ address: contact.address ?? "", maps: mapsUrl(contact) }} />
    </div>
  );
}
