import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { requireCustomer } from "@/lib/customer";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL, ORDER_STEPS, PAYMENT_STATUS_LABEL } from "@/lib/order-status";
import { getSettings } from "@/lib/data";
import { PAYMENT_LABEL, mapsUrl, type Payment } from "@/lib/pricing";

type Item = { id: string; product_name: string; quantity: number; unit_price: number; pattern: string | null; color: string | null; heel: string | null; mat_type: string | null; products: { slug: string } | null };

async function Detail(props: PageProps<"/hesabim/siparisler/[no]">) {
  const { no } = await props.params;
  const { db } = await requireCustomer(`/hesabim/siparisler/${no}`);
  const { data: o } = await db.from("orders").select("*, order_items(id, product_name, quantity, unit_price, pattern, color, heel, mat_type, products(slug))").eq("order_no", no).maybeSingle();
  if (!o) notFound(); // başka müşterinin siparişi RLS nedeniyle hiç dönmez
  const step = o.status === "paid" ? 1 : ORDER_STEPS.indexOf(o.status);
  const pickup = o.delivery_method === "depo";
  const { contact } = await getSettings();
  const maps = mapsUrl(contact);
  return (
    <>
      <Link href="/hesabim/siparisler" className="text-[14px] text-muted hover:text-ink">← Siparişlerim</Link>
      <h1 className="mt-2 text-[26px] font-semibold tracking-tight sm:text-[32px]">Sipariş {o.order_no}</h1>
      <p className="text-[14px] text-muted">{formatDate(o.created_at)}</p>

      {o.status === "cancelled" ? (
        <p className="mt-5 rounded-xl bg-surface p-4 text-[15px]">Bu sipariş iptal edildi.</p>
      ) : (
        <ol className="mt-6 grid grid-cols-4 gap-1 text-center text-[12px] sm:text-[13px]" aria-label="Sipariş durumu">
          {ORDER_STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined}>
              <span className={`mb-1.5 block h-1.5 rounded-full ${i <= step ? "bg-brand" : "bg-line"}`} />
              <span className={i <= step ? "font-semibold text-ink" : "text-muted"}>{ORDER_STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[var(--radius-card)] border border-line">
          <ul className="divide-y divide-line">
            {(o.order_items as Item[]).map((it) => (
              <li key={it.id} className="flex justify-between gap-3 px-4 py-4 text-[14.5px]">
                <div>
                  {it.products ? <Link href={`/urun/${it.products.slug}`} className="hover:text-brand">{it.product_name}</Link> : it.product_name}
                  <p className="text-[13px] text-muted">{it.quantity} × {formatPrice(it.unit_price)}</p>
                </div>
                <span className="font-semibold">{formatPrice(it.quantity * it.unit_price)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-line px-4 py-4 text-[14.5px]">
            {Number(o.cod_fee_total) > 0 ? <div className="flex justify-between"><dt className="text-muted">Kapıda ödeme farkı (dahil)</dt><dd>{formatPrice(o.cod_fee_total)}</dd></div> : null}
            {Number(o.pickup_discount) > 0 ? <div className="flex justify-between"><dt className="text-muted">Depodan teslim indirimi</dt><dd className="text-ok">−{formatPrice(o.pickup_discount)}</dd></div> : null}
            {pickup ? null : <div className="flex justify-between"><dt className="text-muted">Kargo</dt><dd>Ücretsiz</dd></div>}
            <div className="flex justify-between pt-1 text-[16px] font-semibold"><dt>Genel toplam</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-4 text-[14.5px]">
          <section className="rounded-[var(--radius-card)] bg-surface p-4">
            <h2 className="mb-1 font-semibold">Ödeme</h2>
            <p>{PAYMENT_LABEL[(o.payment_method ?? "iban") as Payment] ?? o.payment_method}</p>
            <p className="text-muted">{PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}</p>
          </section>
          {pickup ? (
            <section className="rounded-[var(--radius-card)] bg-surface p-4">
              <h2 className="mb-1 font-semibold">Depodan teslim</h2>
              <p>{o.customer_name} · {o.phone}</p>
              {contact.address ? <p className="text-ink/75">{contact.address}</p> : null}
              {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3 h-10 w-full text-[14px]">Konumu haritada aç</a> : null}
            </section>
          ) : (
            <section className="rounded-[var(--radius-card)] bg-surface p-4">
              <h2 className="mb-1 font-semibold">Teslimat adresi</h2>
              <p>{o.customer_name} · {o.phone}</p>
              <p className="text-ink/75">{o.address}<br />{o.district ? `${o.district} / ` : ""}{o.city}</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export default function OrderDetailPage(props: PageProps<"/hesabim/siparisler/[no]">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Detail {...props} />
    </Suspense>
  );
}
