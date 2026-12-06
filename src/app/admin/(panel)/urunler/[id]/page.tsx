import { notFound } from "next/navigation";
import type { ProductPayload } from "@/app/actions/admin";
import { ProductForm } from "@/components/admin/product-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/data";

export default async function EditProduct(props: PageProps<"/admin/urunler/[id]">) {
  const { id } = await props.params;
  const { db } = await requireAdmin();
  const [{ data: cats }, { data: brands }] = await Promise.all([
    db.from("categories").select("id, name, parent_id, sort").order("sort"),
    db.from("vehicle_brands").select("name, vehicle_models(name)").order("name"),
  ]);
  const categories = (cats ?? []).map((c) => ({ id: c.id, name: c.parent_id ? `— ${c.name}` : c.name }));
  const brandOpts = (brands ?? []).map((b) => ({ name: b.name, models: (b.vehicle_models ?? []).map((m) => m.name) }));

  const { pricing } = await getSettings();
  let initial: ProductPayload = {
    name: "",
    pattern: null,
    colors: ["siyah"],
    heels: ["plastik"],
    mat_types: ["standart"],
    custom_price: "",
    review_note: null,
    is_active: true,
    is_featured: false,
    is_bestseller: false,
    specs: [],
    images: [],
    variants: [],
    fitments: [],
    sort: 0,
  };

  if (id !== "yeni") {
    const { data: p } = await db
      .from("products")
      .select(
        `*, product_images(id, url, alt, width, height, sort, kind, color, mat_type), product_variants(id, name, color_hex, price, stock, sort, is_active),
         product_fitments(year_from, year_to, vehicle_models(name, vehicle_brands(name)))`
      )
      .eq("id", id)
      .maybeSingle();
    if (!p) notFound();
    initial = {
      id: p.id,
      name: p.name,
      slug: p.slug,
      short_description: p.short_description ?? "",
      description: p.description ?? "",
      category_id: p.category_id,
      pattern: p.pattern,
      colors: p.colors ?? ["siyah"],
      heels: p.heels ?? ["plastik"],
      mat_types: p.mat_types ?? ["standart"],
      custom_price: p.custom_price ?? "",
      review_note: p.review_note,
      stock: p.stock ?? "",
      sku: p.sku ?? "",
      is_active: p.is_active,
      is_featured: p.is_featured,
      is_bestseller: p.is_bestseller,
      video_url: p.video_url ?? "",
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      sort: p.sort,
      specs: p.specs ?? [],
      images: [...(p.product_images ?? [])].sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort),
      variants: [...(p.product_variants ?? [])].sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort).map((v: Record<string, unknown>) => ({ ...v, price: v.price ?? "", stock: v.stock ?? "" })) as ProductPayload["variants"],
      fitments: (p.product_fitments ?? []).map((f: { year_from: number | null; year_to: number | null; vehicle_models: { name: string; vehicle_brands: { name: string } } }) => ({
        brand: f.vehicle_models?.vehicle_brands?.name ?? "",
        model: f.vehicle_models?.name ?? "",
        year_from: f.year_from ?? "",
        year_to: f.year_to ?? "",
      })),
    };
  }

  return (
    <>
      <PageHead title={id === "yeni" ? "Yeni ürün" : "Ürünü düzenle"} desc={initial.name || undefined} />
      <ProductForm key={initial.id ?? "new"} initial={initial} categories={categories} brands={brandOpts} pricing={pricing} />
    </>
  );
}
