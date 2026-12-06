import { DiscountTool } from "@/components/admin/discount-tool";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Campaign(props: PageProps<"/admin/kampanya">) {
  const sp = await props.searchParams;
  const ids = typeof sp.ids === "string" ? sp.ids.split(",").filter(Boolean) : [];
  const { db } = await requireAdmin();
  const [{ data: cats }, { count }] = await Promise.all([
    db.from("categories").select("id, name, parent_id").order("sort"),
    db.from("products").select("id", { count: "exact", head: true }).not("compare_at_price", "is", null),
  ]);
  return (
    <>
      <PageHead title="İndirim & Kampanya" desc={`Şu anda ${count ?? 0} üründe indirim var. İndirimli ürünler ana sayfadaki “İndirimdeki ürünler” rafında ve /urunler?indirim=1 sayfasında listelenir.`} />
      <DiscountTool categories={(cats ?? []).map((c) => ({ id: c.id, name: c.parent_id ? `— ${c.name}` : c.name }))} ids={ids} />
    </>
  );
}
