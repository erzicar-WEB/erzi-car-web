import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/order-actions";
import { PageHead, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

export default async function OrderDetail(props: PageProps<"/admin/siparisler/[id]">) {
  const { id } = await props.params;
  const { db } = await requireAdmin();
  const { data: o } = await db.from("orders").select("*, order_items(*, products(slug))").eq("id", id).maybeSingle();
  if (!o) notFound();
  const phone = String(o.phone).replace(/\D/g, "").replace(/^0/, "90");
  return (
    <>
      <PageHead title={`Sipariş ${o.order_no}`} desc={formatDate(o.created_at)} action={<StatusBadge status={o.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="rounded-[var(--radius-card)] border border-line">
          <ul className="divide-y divide-line">
            {o.order_items.map((it: { id: string; product_name: string; variant_name: string | null; quantity: number; unit_price: number; products: { slug: string } | null }) => (
              <li key={it.id} className="flex justify-between gap-3 px-5 py-4 text-[14.5px]">
                <div>
                  {it.products ? <Link href={`/urun/${it.products.slug}`} target="_blank" className="hover:text-brand">{it.product_name}</Link> : it.product_name}
                  {it.variant_name ? <span className="text-muted"> · {it.variant_name}</span> : null}
                  <p className="text-[13px] text-muted">{it.quantity} × {formatPrice(it.unit_price)}</p>
                </div>
                <span className="font-semibold">{formatPrice(it.quantity * it.unit_price)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line px-5 py-4 text-[16px] font-semibold"><span>Toplam</span><span>{formatPrice(o.total)}</span></div>
        </section>
        <div className="space-y-6">
          <section className="rounded-[var(--radius-card)] border border-line p-5 text-[14.5px]">
            <h2 className="mb-3 text-[16px] font-semibold">Müşteri</h2>
            <p className="font-medium">{o.customer_name}</p>
            <p><a href={`tel:${o.phone}`} className="text-brand">{o.phone}</a></p>
            <p className="mt-2 text-ink/80">{o.address}<br />{o.district ? `${o.district} / ` : ""}{o.city}</p>
            {o.note ? <p className="mt-2 rounded-xl bg-surface p-3 text-[13.5px]">Not: {o.note}</p> : null}
            <a href={whatsappUrl(phone, `Merhaba ${o.customer_name}, ${o.order_no} numaralı siparişiniz hakkında yazıyoruz.`)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-4 h-10 w-full text-[14px]">Müşteriye WhatsApp’tan yaz</a>
          </section>
          <OrderActions id={o.id} status={o.status} note={o.admin_note ?? ""} />
        </div>
      </div>
    </>
  );
}
