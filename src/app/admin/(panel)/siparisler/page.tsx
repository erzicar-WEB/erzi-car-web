import Link from "next/link";
import { Empty, ORDER_STATUS, PageHead, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

const PAY_STATUS: Record<string, string> = { bekliyor: "Bekliyor", alindi: "Alındı", iade: "İade", basarisiz: "Başarısız", iptal: "İptal" };

export default async function Orders(props: PageProps<"/admin/siparisler">) {
  const sp = await props.searchParams;
  const durum = typeof sp.durum === "string" ? sp.durum : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const odeme = typeof sp.odeme === "string" ? sp.odeme : "";
  const tahsilat = typeof sp.tahsilat === "string" ? sp.tahsilat : "";
  const uye = sp.uye === "1";
  const { db } = await requireAdmin();
  let query = db.from("orders").select("id, order_no, customer_name, phone, city, total, status, payment_method, payment_status, created_at").order("created_at", { ascending: false }).limit(300);
  if (durum) query = query.eq("status", durum);
  if (uye) query = query.not("user_id", "is", null);
  if (odeme === "iban" || odeme === "kapida") query = query.eq("payment_method", odeme);
  if (Object.keys(PAY_STATUS).includes(tahsilat)) query = query.eq("payment_status", tahsilat);
  if (q) query = query.or(`order_no.ilike.%${q.replace(/[%,()]/g, "")}%,customer_name.ilike.%${q.replace(/[%,()]/g, "")}%,phone.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;
  return (
    <>
      <PageHead title="Siparişler" desc="Sitede oluşturulan ve WhatsApp ile onaylanan siparişler" />
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {[["", "Tümü"], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
          <Link key={k} href={k ? `/admin/siparisler?durum=${k}` : "/admin/siparisler"} className={`shrink-0 rounded-full px-4 py-2 text-[14px] ${durum === k ? "bg-ink text-white" : "bg-surface hover:bg-[#ebebef]"}`}>{l}</Link>
        ))}
      </div>
      <form className="mb-5 flex flex-wrap gap-2">
        {durum ? <input type="hidden" name="durum" value={durum} /> : null}
        <input name="q" defaultValue={q} placeholder="Sipariş no, isim veya telefon" className="input h-11 max-w-[340px]" />
        <select name="odeme" defaultValue={odeme} className="input h-11 w-auto">
          <option value="">Tüm ödeme yöntemleri</option>
          <option value="iban">IBAN / Havale / EFT</option>
          <option value="kapida">Kapıda ödeme</option>
        </select>
        <select name="tahsilat" defaultValue={tahsilat} className="input h-11 w-auto">
          <option value="">Tüm ödeme durumları</option>
          <option value="bekliyor">Ödeme bekleniyor</option>
          <option value="alindi">Ödeme alındı</option>
          <option value="iade">İade</option>
          <option value="basarisiz">Başarısız</option>
          <option value="iptal">İptal</option>
        </select>
        <label className="flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px]"><input type="checkbox" name="uye" value="1" defaultChecked={uye} className="h-4 w-4" /> Yalnızca üye siparişleri</label>
        <button className="btn-dark h-11">Ara</button>
      </form>
      {data?.length ? (
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {data.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/siparisler/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 hover:bg-surface sm:grid-cols-[140px_1fr_140px_120px_120px]">
                <span className="text-[14.5px] font-semibold">{o.order_no}</span>
                <span className="order-3 col-span-2 text-[14px] sm:order-none sm:col-span-1">{o.customer_name} <span className="text-muted">· {o.city}</span></span>
                <span className="hidden text-[13px] text-muted sm:block">{formatDate(o.created_at)}</span>
                <span className="text-right text-[14.5px] font-semibold sm:text-left">{formatPrice(o.total)}<span className="block text-[11.5px] font-normal text-muted">{o.payment_method === "kapida" ? "Kapıda" : "IBAN"} · {PAY_STATUS[o.payment_status as string] ?? "—"}</span></span>
                <span className="hidden sm:block"><StatusBadge status={o.status} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Sipariş bulunamadı.</Empty>
      )}
    </>
  );
}
