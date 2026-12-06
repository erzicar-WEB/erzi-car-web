import { Suspense } from "react";
import { AnnouncementBar } from "@/components/layout/announcement";
import { Footer } from "@/components/layout/footer";
import { Header, HeaderFallback } from "@/components/layout/header";
import { TabBar } from "@/components/layout/tab-bar";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { PricingProvider } from "@/components/shop/pricing-context";
import { getCategories, getSettings } from "@/lib/data";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings] = await Promise.all([getCategories(), getSettings()]);
  const nav = categories.filter((c) => c.parent_id && (c.product_count ?? 0) > 0).map((c) => ({ slug: c.slug, name: c.name }));
  return (
    <PricingProvider pricing={settings.pricing} campaign={settings.campaign} serverNow={settings.cached_at ?? 0}>
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift">
        İçeriğe geç
      </a>
      <AnnouncementBar />
      <Suspense fallback={<HeaderFallback />}>
        <Header categories={nav} />
      </Suspense>
      <main id="icerik" className="flex-1">
        {children}
      </main>
      <Footer />
      <Suspense>
        <WhatsAppFab />
      </Suspense>
      <Suspense>
        <TabBar />
      </Suspense>
    </PricingProvider>
  );
}
