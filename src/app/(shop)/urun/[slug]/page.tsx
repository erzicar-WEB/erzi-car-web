import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuyBox } from "@/components/shop/buy-box";
import { Gallery } from "@/components/shop/gallery";
import { Shelf, ShelfSkeleton } from "@/components/shop/shelf";
import { ReviewForm } from "@/components/shop/review-form";
import { Stars } from "@/components/shop/stars";
import { VariantProvider } from "@/components/shop/variant-context";
import { featureList, startingPrice } from "@/lib/pricing";
import { getAllProductSlugs, getProduct, getRelated, getReviews, getSettings } from "@/lib/data";
import { isInStock, yearsLabel } from "@/lib/format";
import { SITE_URL } from "@/lib/supabase/env";
import type { Product } from "@/lib/types";

/** Mevcut ürün sayfaları derlemede hazırlanır; panelden eklenen yeni ürünler ilk ziyarette üretilip önbelleğe alınır. */
export async function generateStaticParams() {
  const rows = await getAllProductSlugs();
  return rows.length ? rows.map((r) => ({ slug: r.slug })) : [{ slug: "ornek" }];
}

export async function generateMetadata(props: PageProps<"/urun/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduct(slug);
  if (!p) return { title: "Ürün bulunamadı" };
  const description = p.seo_description || p.short_description || p.description?.slice(0, 160) || undefined;
  return {
    title: p.seo_title || p.name,
    description,
    alternates: { canonical: `/urun/${p.slug}` },
    openGraph: { title: p.name, description, url: `/urun/${p.slug}`, images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt ?? p.name })) },
  };
}

function ProductJsonLd({ p, reviews, price }: { p: Product; reviews: { rating: number }[]; price: number }) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.short_description ?? p.description ?? undefined,
    sku: p.sku ?? p.id,
    image: p.images.map((i) => i.url),
    brand: { "@type": "Brand", name: "ERZİ" },
    category: p.category?.name,
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/urun/${p.slug}`,
      priceCurrency: "TRY",
      price: price.toFixed(2),
      availability: isInStock(p.stock) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
  if (reviews.length) {
    data.aggregateRating = { "@type": "AggregateRating", ratingValue: (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1), reviewCount: reviews.length };
  }
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: SITE_URL },
      ...(p.category ? [{ "@type": "ListItem", position: 2, name: p.category.name, item: `${SITE_URL}/kategori/${p.category.slug}` }] : []),
      { "@type": "ListItem", position: p.category ? 3 : 2, name: p.name, item: `${SITE_URL}/urun/${p.slug}` },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([data, crumbs]).replace(/</g, "\\u003c") }} />;
}

async function Related({ p }: { p: Product }) {
  const items = await getRelated(p);
  return <Shelf title="Bunlar da ilginizi çekebilir" items={items} />;
}

async function ProductDetail(props: PageProps<"/urun/[slug]">) {
  const { slug } = await props.params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const [settings, reviews] = await Promise.all([getSettings(), getReviews(p.id, 20)]);
  const start = startingPrice(p, settings.pricing, settings.campaign, settings.cached_at ?? 0).price;
  const features = p.pattern ? featureList(p.pattern, p.mat_types) : p.specs ?? [];
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <>
      {p.price > 0 ? <ProductJsonLd p={p} reviews={reviews} price={start} /> : null}
      <div className="container-x pt-4 sm:pt-8">
        <nav aria-label="Konum" className="mb-4 line-clamp-1 text-[13px] text-muted">
          <Link href="/" className="hover:text-ink">Ana Sayfa</Link>
          <span className="mx-1.5">/</span>
          {p.category ? (
            <>
              <Link href={`/kategori/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link>
              <span className="mx-1.5">/</span>
            </>
          ) : null}
          <span className="text-ink">{p.name}</span>
        </nav>

        <VariantProvider initial={{ color: p.colors[0] ?? "siyah", heel: p.heels[0] ?? "plastik", mat: p.mat_types[0] ?? "standart" }}>
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="-mx-5 sm:mx-0 lg:sticky lg:top-24 lg:self-start">
            <Gallery images={p.images} name={p.name} videoUrl={p.video_url} />
          </div>

          <div className="pb-6">
            {p.category ? <p className="eyebrow mb-2">{p.category.name}</p> : null}
            <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-[34px]">{p.name}</h1>
            {reviews.length ? (
              <a href="#degerlendirmeler" className="mt-2 inline-flex items-center gap-2 text-[14px] text-muted hover:text-ink">
                <Stars value={avg} size={15} /> {avg.toFixed(1)} · {reviews.length} değerlendirme
              </a>
            ) : null}
            {p.short_description ? <p className="mt-4 text-[16px] leading-relaxed text-ink/75">{p.short_description}</p> : null}

            <div className="mt-6">
              <BuyBox product={p} whatsapp={settings.contact.whatsapp} siteUrl={SITE_URL} />
            </div>

            {p.fitments.length ? (
              <section className="mt-10" aria-labelledby="uyum">
                <h2 id="uyum" className="mb-3 text-[17px] font-semibold">Uyumlu araçlar</h2>
                <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
                  {p.fitments.map((f) => (
                    <li key={f.id} className="flex items-center justify-between px-4 py-3 text-[15px]">
                      <Link href={`/urunler?marka=${f.model.brand.slug}&model=${f.model.slug}`} className="hover:text-brand">
                        {f.model.brand.name} {f.model.name}
                      </Link>
                      <span className="text-muted">{yearsLabel(f.year_from, f.year_to) || "Tüm yıllar"}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {features.length ? (
              <section className="mt-10" aria-labelledby="ozellikler">
                <h2 id="ozellikler" className="mb-3 text-[17px] font-semibold">Özellikler</h2>
                <dl className="divide-y divide-line rounded-[var(--radius-card)] bg-surface">
                  {features.map((s) => (
                    <div key={s.label} className="flex justify-between gap-4 px-4 py-3 text-[15px]">
                      <dt className="text-muted-2">{s.label}</dt>
                      <dd className="text-right font-medium">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {p.description ? (
              <section className="mt-10" aria-labelledby="aciklama">
                <h2 id="aciklama" className="mb-3 text-[17px] font-semibold">Ürün açıklaması</h2>
                <div className="space-y-3 text-[15.5px] leading-relaxed whitespace-pre-line text-ink/80">{p.description}</div>
              </section>
            ) : null}
          </div>
        </div>

        </VariantProvider>

        <section id="degerlendirmeler" className="scroll-mt-24 border-t border-line py-12" aria-labelledby="yorum-baslik">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="yorum-baslik" className="section-title">Değerlendirmeler</h2>
              {reviews.length ? (
                <p className="mt-2 flex items-center gap-2 text-[15px] text-muted"><Stars value={avg} /> {avg.toFixed(1)} / 5 · {reviews.length} değerlendirme</p>
              ) : (
                <p className="mt-2 text-[15px] text-muted">Bu ürün için henüz değerlendirme yok.</p>
              )}
            </div>
          </div>
          {reviews.length ? (
            <div className="mb-8 grid gap-3 sm:grid-cols-2">
              {reviews.map((r) => (
                <figure key={r.id} className="rounded-[var(--radius-card)] bg-surface p-5">
                  <Stars value={r.rating} size={15} />
                  <blockquote className="mt-2 text-[15px] leading-relaxed">{r.comment}</blockquote>
                  <figcaption className="mt-3 text-[13px] font-semibold">{r.author_name}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
          <ReviewForm productId={p.id} />
        </section>
      </div>

      <Suspense fallback={<ShelfSkeleton />}>
        <Related p={p} />
      </Suspense>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x pt-4 sm:pt-8" aria-hidden>
      <div className="skeleton mb-4 h-4 w-48" />
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="skeleton aspect-square !rounded-[var(--radius-xl2)]" />
        <div>
          <div className="skeleton h-4 w-32" />
          <div className="skeleton mt-3 h-9 w-[90%]" />
          <div className="skeleton mt-2 h-9 w-[60%]" />
          <div className="skeleton mt-6 h-5 w-[80%]" />
          <div className="skeleton mt-8 h-9 w-40" />
          <div className="skeleton mt-8 h-12 w-full !rounded-full" />
          <div className="skeleton mt-3 h-12 w-full !rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductPage(props: PageProps<"/urun/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetail {...props} />
    </Suspense>
  );
}
