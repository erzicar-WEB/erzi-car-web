import { CategoryManager } from "@/components/admin/category-manager";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Categories() {
  const { db } = await requireAdmin();
  const { data } = await db.from("categories").select("id, parent_id, slug, name, description, image_url, sort, is_active, products(count)").order("sort");
  const rows = (data ?? []).map((c) => ({ ...c, count: (c.products as unknown as { count: number }[])?.[0]?.count ?? 0 }));
  return (
    <>
      <PageHead title="Kategoriler" desc="Ürün gruplarını yönetin. Yeni aksesuar türleri için yeni bir üst kategori oluşturabilirsiniz." />
      <CategoryManager rows={rows} />
    </>
  );
}
