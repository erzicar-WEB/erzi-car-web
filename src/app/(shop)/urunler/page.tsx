import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton, CatalogView } from "@/components/shop/catalog-view";
import type { CatalogQuery } from "@/lib/types";

export const metadata: Metadata = {
  title: "Tüm Ürünler",
  description: "Araca özel 8D tam havuzlu, EVA, TPE ve el dikişli oto paspasları. Marka, model ve yıla göre filtreleyin.",
  alternates: { canonical: "/urunler" },
};

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const query = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as CatalogQuery;
  return <CatalogView query={query} basePath="/urunler" />;
}

export default function ProductsPage(props: PageProps<"/urunler">) {
  return (
    <div className="container-x pb-10">
      <Suspense fallback={<CatalogSkeleton />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
