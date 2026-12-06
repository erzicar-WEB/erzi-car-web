import Link from "next/link";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/format";

export default async function Customers(props: PageProps<"/admin/musteriler">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()]/g, "").slice(0, 60) : "";
  const { db } = await requireAdmin();
  let query = db.from("customers").select("id, email, first_name, last_name, phone, created_at").order("created_at", { ascending: false }).limit(300);
  if (q) query = query.or(`email.ilike.%${q}%,first_name.ilike.%${q}%,last_name.ilike.%${q}%,phone.ilike.%${q}%`);
  const [{ data }, { data: admins }] = await Promise.all([query, db.from("admins").select("user_id")]);
  const adminIds = new Set((admins ?? []).map((a) => a.user_id));
  const list = (data ?? []).filter((c) => !adminIds.has(c.id));
  const { data: orders } = list.length ? await db.from("orders").select("user_id").in("user_id", list.map((c) => c.id)) : { data: [] };
  const count = new Map<string, number>();
  for (const o of orders ?? []) count.set(o.user_id as string, (count.get(o.user_id as string) ?? 0) + 1);
  return (
    <>
      <PageHead title="Müşteriler" desc="Üye olan müşteriler. Misafir siparişler üyelikle otomatik eşleştirilmez." />
      <form className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="İsim, e-posta veya telefon" className="input h-11 max-w-[340px]" />
        <button className="btn-dark h-11">Ara</button>
      </form>
      {list.length ? (
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/musteriler/${c.id}`} className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-3.5 hover:bg-surface sm:grid-cols-[1fr_1fr_120px_90px]">
                <span className="text-[14.5px] font-semibold">{[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}</span>
                <span className="order-3 col-span-2 truncate text-[13.5px] text-muted sm:order-none sm:col-span-1">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span>
                <span className="hidden text-[13px] text-muted sm:block">{formatDate(c.created_at)}</span>
                <span className="text-right text-[13.5px]">{count.get(c.id) ?? 0} sipariş</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Müşteri bulunamadı.</Empty>
      )}
    </>
  );
}
