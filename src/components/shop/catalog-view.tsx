import Link from "next/link";
import { Suspense } from "react";
import { getCatalog, getCategories, getVehicleTree } from "@/lib/data";
import type { CatalogQuery } from "@/lib/types";
import { CatalogFilters } from "./catalog-filters";
import { ProductGrid, ProductGridSkeleton } from "./product-card";
import { ChevronLeft, ChevronRight } from "../ui/icons";

function qs(base: CatalogQuery, patch: Partial<CatalogQuery>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v) p.set(k, String(v));
  return p.size ? `?${p}` : "";
}

export async function CatalogView({ query, categorySlug, basePath }: { query: CatalogQuery; categorySlug?: string; basePath: string }) {
  const q: CatalogQuery = { ...query, kategori: categorySlug ?? query.kategori };
  const [res, brands, categories] = await Promise.all([getCatalog(q), getVehicleTree(), getCategories()]);
  const category = categories.find((c) => c.slug === q.kategori);
  const brand = brands.find((b) => b.slug === q.marka);
  const model = brand?.models.find((m) => m.slug === q.model);

  let title = category?.name ?? "Tüm Ürünler";
  if (q.q) title = `“${q.q}” için sonuçlar`;
  else if (brand) title = [brand.name, model?.name, q.yil].filter(Boolean).join(" ") + " için ürünler";
  else if (q.indirim === "1") title = "İndirimdeki Ürünler";

  const subCats = categories
    .filter((c) => c.parent_id && (c.product_count ?? 0) > 0)
    .map((c) => ({ slug: c.slug, name: c.name, count: c.product_count ?? 0 }));
  const { kategori: _k, ...urlQuery } = query;
  void _k;
  const linkBase = categorySlug ? urlQuery : query;

  return (
    <>
      <header className="pt-8 pb-6 sm:pt-12 sm:pb-8">
        <nav aria-label="Konum" className="mb-3 text-[13px] text-muted">
          <Link href="/" className="hover:text-ink">Ana Sayfa</Link>
          <span className="mx-1.5">/</span>
          {category ? (
            <>
              <Link href="/urunler" className="hover:text-ink">Ürünler</Link>
              <span className="mx-1.5">/</span>
              <span className="text-ink">{category.name}</span>
            </>
          ) : (
            <span className="text-ink">Ürünler</span>
          )}
        </nav>
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em] sm:text-[44px]">{title}</h1>
        <p className="mt-2 text-[15px] text-muted">{res.total} ürün{category?.description && !q.q ? ` · ${category.description}` : ""}</p>
      </header>

      <div className="lg:grid lg:grid-cols-[232px_1fr] lg:gap-x-12">
        <Suspense fallback={<div className="mb-6 h-10" />}>
          <CatalogFilters brands={brands} categories={subCats} lockedCategory={categorySlug} />
        </Suspense>

        <div className="lg:col-start-2">
          {res.items.length ? (
            <>
              <h2 className="sr-only">Ürünler</h2>
              <ProductGrid items={res.items} priorityCount={4} />
            </>
          ) : (
            <div className="rounded-[var(--radius-xl2)] bg-surface px-6 py-16 text-center">
              <h2 className="text-[20px] font-semibold">Eşleşen ürün bulunamadı</h2>
              <p className="mx-auto mt-2 max-w-[40ch] text-[15px] text-muted">
                Filtreleri azaltmayı deneyin{brand ? ` veya ${brand.name} için tüm modellere göz atın` : ""}. Aracınızı bulamazsanız WhatsApp’tan yazın, birlikte bakalım.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {brand ? <Link href={`${basePath}?marka=${brand.slug}`} className="btn-primary">{brand.name} ürünleri</Link> : null}
                <Link href={basePath} className="btn-ghost bg-white">Filtreleri temizle</Link>
              </div>
            </div>
          )}

          {res.pages > 1 ? (
            <nav aria-label="Sayfalar" className="mt-12 flex items-center justify-center gap-2">
              {res.page > 1 ? (
                <Link href={`${basePath}${qs(linkBase, { sayfa: String(res.page - 1) })}`} className="btn-ghost h-10 w-10 px-0" aria-label="Önceki sayfa">
                  <ChevronLeft size={18} />
                </Link>
              ) : null}
              {Array.from({ length: res.pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === res.pages || Math.abs(n - res.page) <= 1)
                .map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-2">
                    {i > 0 && n - arr[i - 1] > 1 ? <span className="text-muted">…</span> : null}
                    <Link
                      href={`${basePath}${qs(linkBase, { sayfa: n === 1 ? undefined : String(n) })}`}
                      aria-current={n === res.page ? "page" : undefined}
                      className={`grid h-10 min-w-10 place-items-center rounded-full px-3 text-[14px] font-medium ${n === res.page ? "bg-ink text-white" : "hover:bg-surface"}`}
                    >
                      {n}
                    </Link>
                  </span>
                ))}
              {res.page < res.pages ? (
                <Link href={`${basePath}${qs(linkBase, { sayfa: String(res.page + 1) })}`} className="btn-ghost h-10 w-10 px-0" aria-label="Sonraki sayfa">
                  <ChevronRight size={18} />
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </div>
    </>
  );
}

export function CatalogSkeleton() {
  return (
    <>
      <div className="pt-8 pb-6 sm:pt-12 sm:pb-8" aria-hidden>
        <div className="skeleton mb-4 h-4 w-40" />
        <div className="skeleton h-10 w-64 sm:h-12" />
        <div className="skeleton mt-3 h-4 w-20" />
      </div>
      <div className="lg:grid lg:grid-cols-[232px_1fr] lg:gap-x-12">
        <div className="hidden space-y-3 lg:block" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => <div key={i} className="skeleton h-9" />)}
        </div>
        <div>
          <div className="mb-6 flex justify-end"><div className="skeleton h-10 w-40 !rounded-full" /></div>
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </>
  );
}
