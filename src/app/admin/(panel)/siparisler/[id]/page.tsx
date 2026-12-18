import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/order-actions";
import { PageHead, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/data";
import { customerMessage, whatsappUrl } from "@/lib/whatsapp";
import { PROVIDER_LABEL, type PaymentProviderId } from "@/lib/payments";
import { COLOR_LABEL, DELIVERY_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, PAYMENT_LABEL, mapsUrl, type Delivery, type Color, type Heel, type MatType, type Pattern, type Payment } from "@/lib/pricing";

export default async function OrderDetail(props: PageProps<"/admin/siparisler/[id]">) {
  const { id } = await props.params;
  const { db } = await requireAdmin();
  const { data: o } = await db.from("orders").select("*, order_items(*, products(slug)), payments(id, provider, status, amount, provider_ref, created_at, updated_at)").eq("id", id).maybeSingle();
  if (!o) notFound();
  const phone = String(o.phone).replace(/\D/g, "").replace(/^0/, "90");
  const { contact } = await getSettings();
  const delivery: Delivery = o.delivery_method === "depo" ? "depo" : "kargo";
  const toCustomer = customerMessage({ name: o.customer_name, orderNo: o.order_no, total: Number(o.total), delivery, pickup: { address: contact.address ?? "", maps: mapsUrl(contact) } });
  return (
    <>
      <PageHead title={`Sipariş ${o.order_no}`} desc={formatDate(o.created_at)} action={<StatusBadge status={o.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="rounded-[var(--radius-card)] border border-line">
          <ul className="divide-y divide-line">
            {o.order_items.map((it: { id: string; product_name: string; variant_name: string | null; quantity: number; unit_price: number; normal_price: number | null; discount: number | null; cod_fee: number | null; pattern: string | null; color: string | null; heel: string | null; mat_type: string | null; products: { slug: string } | null }) => (
              <li key={it.id} className="flex justify-between gap-3 px-5 py-4 text-[14.5px]">
                <div>
                  {it.products ? <Link href={`/urun/${it.products.slug}`} target="_blank" className="hover:text-brand">{it.product_name}</Link> : it.product_name}
                  {it.variant_name ? <span className="text-muted"> · {it.variant_name}</span> : null}
                  {it.pattern ? (
                    <p className="text-[13px] text-muted">
                      {[PATTERN_LABEL[it.pattern as Pattern], it.color ? COLOR_LABEL[it.color as Color] : null, it.mat_type ? MAT_LABEL[it.mat_type as MatType] : null, it.heel ? HEEL_LABEL[it.heel as Heel] : null].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                  <p className="text-[13px] text-muted">
                    {it.quantity} × {formatPrice(it.unit_price)}
                    {it.normal_price != null ? ` (normal ${formatPrice(it.normal_price)}${it.discount ? `, indirim ${formatPrice(it.discount)}` : ""}${it.cod_fee ? `, kapıda farkı ${formatPrice(it.cod_fee)}` : ""})` : ""}
                  </p>
                </div>
                <span className="font-semibold">{formatPrice(it.quantity * it.unit_price)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-line px-5 py-4 text-[14.5px]">
            <div className="flex justify-between"><dt className="text-muted">Teslimat</dt><dd className={delivery === "depo" ? "font-medium text-brand" : ""}>{DELIVERY_LABEL[delivery]}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Ödeme yöntemi</dt><dd>{PAYMENT_LABEL[(o.payment_method ?? "iban") as Payment]}</dd></div>
            {(o.payments ?? []).map((pm: { id: string; provider: PaymentProviderId; status: string; amount: number; provider_ref: string | null; updated_at: string }) => (
              <div key={pm.id} className="flex justify-between text-[13px] text-muted"><dt>Ödeme kaydı · {PROVIDER_LABEL[pm.provider]}{pm.provider_ref ? ` · ${pm.provider_ref}` : ""}</dt><dd>{pm.status} · {formatPrice(pm.amount)}</dd></div>
            ))}
            {o.normal_total != null ? <div className="flex justify-between"><dt className="text-muted">Normal toplam</dt><dd>{formatPrice(o.normal_total)}</dd></div> : null}
            {Number(o.discount_total) > 0 ? <div className="flex justify-between"><dt className="text-muted">Kampanya indirimi</dt><dd>−{formatPrice(o.discount_total)}</dd></div> : null}
            {Number(o.cod_fee_total) > 0 ? <div className="flex justify-between"><dt className="text-muted">Kapıda ödeme farkı</dt><dd>{formatPrice(o.cod_fee_total)}</dd></div> : null}
            {Number(o.pickup_discount) > 0 ? <div className="flex justify-between"><dt className="text-muted">Depodan teslim indirimi</dt><dd>−{formatPrice(o.pickup_discount)}</dd></div> : null}
            {delivery === "kargo" ? <div className="flex justify-between"><dt className="text-muted">Kargo</dt><dd>Ücretsiz</dd></div> : null}
            <div className="flex justify-between pt-1 text-[16px] font-semibold"><dt>Genel toplam</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-6">
          <section className="rounded-[var(--radius-card)] border border-line p-5 text-[14.5px]">
            <h2 className="mb-3 text-[16px] font-semibold">Müşteri</h2>
            <p className="font-medium">{o.customer_name}</p>
            <p><a href={`tel:${o.phone}`} className="text-brand">{o.phone}</a></p>
            {o.email ? <p><a href={`mailto:${o.email}`} className="text-brand">{o.email}</a></p> : null}
            <p className="mt-1 text-[13px] text-muted">{o.user_id ? <Link href={`/admin/musteriler/${o.user_id}`} className="text-brand">Üye siparişi · müşteri kartı</Link> : "Misafir siparişi"}</p>
            {delivery === "depo" ? <p className="mt-2 font-medium text-brand">Depodan teslim alacak</p> : <p className="mt-2 text-ink/80">{o.address}<br />{o.district ? `${o.district} / ` : ""}{o.city}</p>}
            {o.note ? <p className="mt-2 rounded-xl bg-surface p-3 text-[13.5px]">Not: {o.note}</p> : null}
            <a href={whatsappUrl(phone, toCustomer)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-4 h-10 w-full text-[14px]">{delivery === "depo" ? "Müşteriye sipariş kodu + konum gönder" : "Müşteriye sipariş kodunu gönder"}</a>
          </section>
          <OrderActions id={o.id} status={o.status} note={o.admin_note ?? ""} paymentStatus={o.payment_status ?? "bekliyor"} />
        </div>
      </div>
    </>
  );
}
