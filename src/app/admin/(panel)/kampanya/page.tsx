import { PricingForm } from "@/components/admin/pricing-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_CAMPAIGN, DEFAULT_PRICING, type CampaignSettings, type PricingSettings } from "@/lib/pricing";

export default async function PricingPage() {
  const { db } = await requireAdmin();
  const { data } = await db.from("site_settings").select("key, value").in("key", ["pricing", "campaign"]);
  const get = <T,>(k: string, d: T) => ({ ...d, ...((data ?? []).find((r) => r.key === k)?.value ?? {}) }) as T;
  return (
    <>
      <PageHead title="Fiyat & Kampanya" desc="Tüm fiyatlar buradaki kurallardan hesaplanır; sipariş tutarı her zaman sunucuda hesaplanır." />
      <PricingForm pricing={get<PricingSettings>("pricing", DEFAULT_PRICING)} campaign={get<CampaignSettings>("campaign", DEFAULT_CAMPAIGN)} />
    </>
  );
}
