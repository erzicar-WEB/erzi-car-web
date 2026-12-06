import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";
import { PAYMENT_STATUS_LABEL } from "@/lib/order-status";

export default async function CustomerDetail(props: PageProps<"/admin/musteriler/[id]">) {
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await requireAdmin();
  const [{ data: c }, { data: orders }, { data: addresses }, { count: reviews }] = await Promise.all([
    db.from("customers").select("*").eq("id", id).maybeSingle(),
    db.from("orders").select("id, order_no, total, status, payment_method, payment_status, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(200),
    db.from("customer_addresses").select("id, title, city, district, neighborhood, street, is_default").eq("user_id", id).order("is_default", { ascending: false }),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", id),
  ]);
  if (!c) notFound();
  const spent = (orders ?? []).filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0);
  return (
    <>
      <PageHead title={[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email} desc={`Üyelik: ${formatDate(c.created_at)}`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="rounded-[var(--radius-card)] border border-line">
          <h2 className="border-b border-line px-5 py-3 text-[16px] font-semibold">Siparişler ({orders?.length ?? 0}) · {formatPrice(spent)}</h2>
          {orders?.length ? (
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/siparisler/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-[14.5px] hover:bg-surface">
                    <span><span className="font-semibold">{o.order_no}</span> <span className="text-muted">· {formatDate(o.created_at)}</span></span>
                    <span className="flex items-center gap-3">
                      <span className="text-right">{formatPrice(o.total)}<span className="block text-[11.5px] text-muted">{o.payment_method === "kapida" ? "Kapıda" : "IBAN"} · {PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}</span></span>
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-4 text-[14.5px] text-muted">Bu üyeye bağlı sipariş yok.</p>
          )}
        </section>
        <div className="space-y-6">
          <section className="rounded-[var(--radius-card)] border border-line p-5 text-[14.5px]">
            <h2 className="mb-3 text-[16px] font-semibold">İletişim</h2>
            <p><a href={`mailto:${c.email}`} className="text-brand">{c.email}</a></p>
            {c.phone ? <p><a href={`tel:${c.phone}`} className="text-brand">{c.phone}</a></p> : null}
            <p className="mt-2 text-[13px] text-muted">KVKK onayı: {c.kvkk_accepted_at ? formatDate(c.kvkk_accepted_at) : "—"} · {reviews ?? 0} değerlendirme</p>
          </section>
          <section className="rounded-[var(--radius-card)] border border-line p-5 text-[14.5px]">
            <h2 className="mb-3 text-[16px] font-semibold">Kayıtlı adresler</h2>
            {addresses?.length ? (
              <ul className="space-y-2">
                {addresses.map((a) => (
                  <li key={a.id}><span className="font-medium">{a.title}</span>{a.is_default ? " (varsayılan)" : ""}<br /><span className="text-muted">{a.neighborhood} Mah., {a.street} · {a.district} / {a.city}</span></li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Kayıtlı adres yok.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
