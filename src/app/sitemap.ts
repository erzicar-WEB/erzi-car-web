import type { MetadataRoute } from "next";
import { getAllProductSlugs, getCategories } from "@/lib/data";
import { SITE_URL } from "@/lib/supabase/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getAllProductSlugs(), getCategories()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/urunler`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/hakkimizda`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/iletisim`, changeFrequency: "yearly", priority: 0.3 },
    ...categories.filter((c) => (c.product_count ?? 0) > 0).map((c) => ({ url: `${SITE_URL}/kategori/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${SITE_URL}/urun/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
