"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import { formatPrice } from "@/lib/format";
import { DEFAULT_CAMPAIGN, DEFAULT_PRICING, campaignActive, startingPrice, type CampaignSettings, type MatType, type PricingSettings } from "@/lib/pricing";

type Ctx = { pricing: PricingSettings; campaign: CampaignSettings; serverNow: number };
const PricingContext = createContext<Ctx>({ pricing: DEFAULT_PRICING, campaign: DEFAULT_CAMPAIGN, serverNow: 0 });

export function PricingProvider({ pricing, campaign, serverNow, children }: Ctx & { children: React.ReactNode }) {
  return <PricingContext.Provider value={{ pricing, campaign, serverNow }}>{children}</PricingContext.Provider>;
}

// Dakikalık saat: kampanya bitişinde fiyatlar sayfa yenilenmeden normale döner.
const minute = () => Math.floor(Date.now() / 60000) * 60000;
const subscribeClock = (cb: () => void) => {
  const t = setInterval(cb, 30000);
  return () => clearInterval(t);
};

export function usePricing() {
  const ctx = useContext(PricingContext);
  const now = useSyncExternalStore(subscribeClock, minute, () => ctx.serverNow);
  const active = campaignActive(ctx.campaign, now);
  // İndirim iddiası ve üstü çizili fiyat yalnızca fiyat geçmişi doğrulanmışsa gösterilir.
  return { ...ctx, now, active, showDiscount: active && ctx.campaign.history_verified };
}

/** Fiyat gösterimi: geçerli fiyat; doğrulanmış kampanyada normal fiyat üstü çizili + indirim tutarı. */
export function PriceTag({ normal, discount, size = "md", suffix }: { normal: number; discount: number; size?: "md" | "lg"; suffix?: string }) {
  const { showDiscount } = usePricing();
  const price = normal - discount;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5" suppressHydrationWarning>
      <span className={size === "lg" ? "text-[28px] font-semibold tracking-tight" : "text-[16px] font-semibold"}>
        {formatPrice(price)}
        {suffix ? <span className="ml-1 text-[13px] font-normal text-muted">{suffix}</span> : null}
      </span>
      {showDiscount && discount > 0 ? (
        <>
          <span className={`${size === "lg" ? "text-[17px]" : "text-[13px]"} text-muted line-through`}>{formatPrice(normal)}</span>
          <span className={`${size === "lg" ? "text-[15px]" : "text-[12px]"} font-semibold text-sale`}>{formatPrice(discount)} indirim</span>
        </>
      ) : null}
    </div>
  );
}

export function CardPrice({ custom_price, mat_types }: { custom_price: number | null; mat_types: MatType[] }) {
  const { pricing, campaign, now } = usePricing();
  const p = startingPrice({ custom_price, mat_types }, pricing, campaign, now);
  return <PriceTag normal={p.normal} discount={p.discount} />;
}

export function CampaignChip() {
  const { active, showDiscount, campaign } = usePricing();
  if (!active) return null;
  return (
    <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white" suppressHydrationWarning>
      {showDiscount ? `${formatPrice(campaign.amount)} indirim` : "Kışa özel"}
    </span>
  );
}
