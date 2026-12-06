import Link from "next/link";
import { ProductTable } from "@/components/admin/product-table";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { trNormalize } from "@/lib/slug";

export default async function AdminProducts(props: PageProps<"/admin/urunler">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const durum = typeof sp.durum === "string" ? sp.durum : "";
  const kategori = typeof sp.kategori === "string" ? sp.kategori : "";
  const { db } = await requireAdmin();
  let query = db
    .from("products")
    .select("id, slug, name, price, custom_price, pattern, colors, mat_types, review_note, stock, is_active, is_featured, is_bestseller, category_id, product_images(url, sort, kind)")
    .order("sort")
    .order("created_at", { ascending: false })
    .limit(1000);
  for (const t of trNormalize(q).split(/\s+/).filter(Boolean)) query = query.ilike("search_text", `%${t.replace(/[%_,()]/g, "")}%`);
  if (durum === "aktif") query = query.eq("is_active", true);
  if (durum === "pasif") query = query.eq("is_active", false);
  if (durum === "fiyatsiz") query = query.lte("price", 0);
  if (durum === "supheli") query = query.not("review_note", "is", null);
  if (durum === "halili") query = query.contains("mat_types", ["halili"]);
  if (durum === "bej") query = query.contains("colors", ["bej"]);
  const desen = typeof sp.desen === "string" ? sp.desen : "";
  if (desen === "yok") query = query.is("pattern", null);
  else if (desen) query = query.eq("pattern", desen);
  if (durum === "tukendi") query = query.eq("stock", 0);
  if (kategori) query = query.eq("category_id", kategori);
  const [{ data }, { data: cats }] = await Promise.all([query, db.from("categories").select("id, name").order("sort")]);
  let rows = (data ?? []).map((p) => ({ ...p, image: [...(p.product_images ?? [])].sort((a, b) => a.sort - b.sort).find((i) => i.kind !== "arac")?.url ?? null }));
  if (durum === "gorselsiz") rows = rows.filter((r) => !r.image);

  return (
    <>
      <PageHead title="Ürünler" desc={`${rows.length} ürün`} action={<Link href="/admin/urunler/yeni" className="btn-primary">+ Yeni ürün</Link>} />
      <form className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Ürün, marka veya model ara" className="input h-11 max-w-[320px] flex-1" />
        <select name="durum" defaultValue={durum} className="input h-11 w-auto">
          <option value="">Tüm durumlar</option>
          <option value="aktif">Aktif</option>
          <option value="pasif">Pasif</option>
          <option value="fiyatsiz">Fiyatı eksik</option>
          <option value="supheli">Şüpheli eşleşme (kontrol notu)</option>
          <option value="halili">Halılı seçenekli</option>
          <option value="bej">Bej seçenekli</option>
          <option value="tukendi">Tükenen</option>
          <option value="gorselsiz">Görseli olmayan</option>
        </select>
        <select name="desen" defaultValue={typeof sp.desen === "string" ? sp.desen : ""} className="input h-11 w-auto">
          <option value="">Tüm desenler</option>
          <option value="diamond">Diamond</option>
          <option value="pirinc">Pirinç Desen</option>
          <option value="cizgili">Çizgili</option>
          <option value="parlak">Parlak</option>
          <option value="yok">Desen belirlenmemiş</option>
        </select>
        <select name="kategori" defaultValue={kategori} className="input h-11 w-auto">
          <option value="">Tüm kategoriler</option>
          {(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn-dark h-11">Filtrele</button>
      </form>
      <ProductTable rows={rows} />
    </>
  );
}
