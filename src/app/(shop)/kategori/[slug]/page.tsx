import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogSkeleton, CatalogView } from "@/components/shop/catalog-view";
import { getCategories } from "@/lib/data";
import type { CatalogQuery } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/kategori/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return { title: "Kategori bulunamadı" };
  return {
    title: cat.name,
    description: cat.description ?? `${cat.name} — araca özel kalıp oto paspasları. ERZİ Oto Aksesuar.`,
    alternates: { canonical: `/kategori/${slug}` },
  };
}

async function Results(props: PageProps<"/kategori/[slug]">) {
  const [{ slug }, sp] = await Promise.all([props.params, props.searchParams]);
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  const query = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as CatalogQuery;
  return <CatalogView query={query} categorySlug={slug} basePath={`/kategori/${slug}`} />;
}

export default function CategoryPage(props: PageProps<"/kategori/[slug]">) {
  return (
    <div className="container-x pb-10">
      <Suspense fallback={<CatalogSkeleton />}>
        <Results {...props} />
      </Suspense>
    </div>
  );
}
