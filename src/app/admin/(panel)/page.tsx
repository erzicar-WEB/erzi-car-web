import Link from "next/link";
import { Empty, PageHead, Stat, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

/** İstek anındaki tarih (panel sayfası her istekte sunucuda çalışır; önbelleğe alınmaz). */
function isoDaysAgo(days: number) {
  return new Date(Date.now() - days * 864e5).toISOString();
}

export default async function Dashboard() {
  const { db } = await requireAdmin();
  const since30 = isoDaysAgo(30);
  const [orders, recent, products, inactive, lowStock, pendingReviews, items] = await Promise.all([
    db.from("orders").select("status, total, created_at"),
    db.from("orders").select("id, order_no, customer_name, total, status, created_at").order("created_at", { ascending: false }).limit(8),
    db.from("products").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", false),
    db.from("products").select("id, name, stock").not("stock", "is", null).lte("stock", 3).eq("is_active", true).order("stock").limit(8),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("is_approved", false),
    db.from("order_items").select("product_name, quantity, unit_price, orders!inner(status)").neq("orders.status", "cancelled"),
  ]);

  const all = orders.data ?? [];
  const valid = all.filter((o) => o.status !== "cancelled");
  const revenue = valid.filter((o) => o.status !== "new").reduce((s, o) => s + Number(o.total), 0);
  const last30 = valid.filter((o) => o.created_at >= since30);
  const newCount = all.filter((o) => o.status === "new").length;

  const top = new Map<string, { qty: number; total: number }>();
  for (const it of items.data ?? []) {
    const t = top.get(it.product_name) ?? { qty: 0, total: 0 };
    t.qty += it.quantity;
    t.total += it.quantity * Number(it.unit_price);
    top.set(it.product_name, t);
  }
  const topList = [...top.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 6);

  return (
    <>
      <PageHead title="Genel Bakış" desc="Satış ve katalog özetiniz" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bekleyen sipariş" value={newCount} hint="Onay bekliyor" href="/admin/siparisler?durum=new" />
        <Stat label="Son 30 gün sipariş" value={last30.length} hint={formatPrice(last30.reduce((s, o) => s + Number(o.total), 0))} />
        <Stat label="Onaylı ciro (toplam)" value={formatPrice(revenue)} hint={`${valid.filter((o) => o.status !== "new").length} sipariş`} />
        <Stat label="Ürünler" value={products.count ?? 0} hint={`${inactive.count ?? 0} pasif`} href="/admin/urunler" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold">Son siparişler</h2>
            <Link href="/admin/siparisler" className="text-[14px] text-brand">Tümü</Link>
          </div>
          {recent.data?.length ? (
            <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
              {recent.data.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/siparisler/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface">
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium">{o.order_no} · {o.customer_name}</p>
                      <p className="text-[12.5px] text-muted">{formatDate(o.created_at)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-[14px] font-semibold">{formatPrice(o.total)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Henüz sipariş yok.</Empty>
          )}
        </section>

        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-[17px] font-semibold">En çok satanlar</h2>
            {topList.length ? (
              <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
                {topList.map(([name, t]) => (
                  <li key={name} className="flex justify-between gap-3 px-4 py-3 text-[14px]">
                    <span className="line-clamp-1">{name}</span>
                    <span className="shrink-0 text-muted">{t.qty} adet</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Sipariş geldikçe burada görünecek.</Empty>
            )}
          </section>
          <section>
            <h2 className="mb-3 text-[17px] font-semibold">Azalan stok</h2>
            {lowStock.data?.length ? (
              <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
                {lowStock.data.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/urunler/${p.id}`} className="flex justify-between gap-3 px-4 py-3 text-[14px] hover:bg-surface">
                      <span className="line-clamp-1">{p.name}</span>
                      <span className={`shrink-0 font-semibold ${p.stock === 0 ? "text-sale" : "text-[#a05a00]"}`}>{p.stock}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Stok takibi yapılan üründe azalma yok.</Empty>
            )}
          </section>
          {pendingReviews.count ? (
            <Link href="/admin/yorumlar" className="block rounded-[var(--radius-card)] bg-brand-soft px-5 py-4 text-[14.5px] text-brand">
              {pendingReviews.count} yorum onay bekliyor →
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
