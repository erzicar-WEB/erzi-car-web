import { Suspense } from "react";
import { Advantages } from "@/components/home/advantages";
import { Collections, CollectionsSkeleton } from "@/components/home/collections";
import { Hero } from "@/components/home/hero";
import { VideoStrip } from "@/components/home/video-strip";
import { PromoBanners } from "@/components/home/promo-banners";
import { ReviewsSection } from "@/components/home/reviews";
import { WhatsAppCta } from "@/components/home/whatsapp-cta";
import { Shelf, ShelfSkeleton } from "@/components/shop/shelf";
import { VehicleFinder } from "@/components/shop/vehicle-finder";
import { getBanners, getReviews, getSettings, getShelf, getVehicleTree } from "@/lib/data";
import { SITE_URL } from "@/lib/supabase/env";

async function Shelves() {
  const [best, fresh] = await Promise.all([getShelf("bestseller"), getShelf("new")]);
  return (
    <>
      <Shelf title="Çok satanlar" href="/urunler" items={best} />
      <Shelf title="Yeni gelenler" href="/urunler?sirala=yeni" items={fresh} />
    </>
  );
}

export default async function HomePage() {
  const [banners, brands, settings, reviews] = await Promise.all([getBanners(), getVehicleTree(), getSettings(), getReviews()]);
  const hero = banners.find((b) => b.placement === "hero");
  const promos = banners.filter((b) => b.placement === "promo");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ERZİ Oto Aksesuar",
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    email: settings.contact.email || undefined,
    telephone: settings.contact.phone || undefined,
    sameAs: Object.values(settings.social ?? {}).filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero banner={hero} />

      <section id="aracini-sec" className="relative z-10 scroll-mt-20">
        <div className="container-x -mt-10 sm:-mt-14">
          <div className="rounded-[var(--radius-xl2)] bg-white p-5 shadow-lift sm:p-7">
            <h2 className="mb-1 text-[20px] font-semibold tracking-tight sm:text-[22px]">Aracına uygun paspası bul</h2>
            <p className="mb-5 text-[14.5px] text-muted">Marka, model ve yıl seçin; yalnızca aracınıza uyan ürünleri gösterelim.</p>
            <VehicleFinder brands={brands} />
          </div>
        </div>
      </section>

      <Suspense fallback={<CollectionsSkeleton />}>
        <Collections />
      </Suspense>

      <VideoStrip videos={Array.isArray(settings.videos) ? settings.videos.filter((v) => v?.url) : []} />

      <Suspense fallback={<ShelfSkeleton />}>
        <Shelves />
      </Suspense>

      <PromoBanners banners={promos} />
      <Advantages items={settings.advantages} />
      <ReviewsSection reviews={reviews} />
      <WhatsAppCta number={settings.contact.whatsapp} />
    </>
  );
}
