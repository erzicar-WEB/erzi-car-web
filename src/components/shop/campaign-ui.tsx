"use client";
import { formatPrice } from "@/lib/format";
import { startingPrice } from "@/lib/pricing";
import { usePricing } from "./pricing-context";

const endLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" }) : null;

/** Hero altındaki fiyat satırı; indirim iddiası yalnızca fiyat geçmişi doğrulanmışsa. */
export function HeroOffer({ dark }: { dark?: boolean }) {
  const { pricing, campaign, active, showDiscount, now } = usePricing();
  const from = startingPrice({ custom_price: null }, pricing, campaign, now).price;
  const end = endLabel(campaign.ends_at);
  return (
    <div className="mt-4" suppressHydrationWarning>
      <p className={`text-[17px] font-semibold sm:text-[19px] ${dark ? "text-white" : "text-ink"}`}>{formatPrice(from)}’den başlayan fiyatlarla</p>
      {active && showDiscount ? (
        <p className={`mt-1 text-[15px] font-medium ${dark ? "text-white/85" : "text-brand"}`}>
          {campaign.name}{end ? ` · ${end}’a kadar` : ""}
        </p>
      ) : null}
      <p className={`mt-1 text-[14px] ${dark ? "text-white/70" : "text-muted"}`}>Ücretsiz kargo · Kapıda ödeme seçeneği</p>
    </div>
  );
}

/** Duyuru metni: kampanya aktif ve doğrulanmışsa kampanya, değilse kayıtlı duyuru. */
export function AnnouncementText({ fallback }: { fallback: string }) {
  const { campaign, active, showDiscount, pricing, now } = usePricing();
  const end = endLabel(campaign.ends_at);
  const from = startingPrice({ custom_price: null }, pricing, campaign, now).price;
  const text = active && showDiscount ? `${campaign.name}${end ? ` · ${end}’a kadar` : ""} · Ücretsiz kargo` : fallback || `${formatPrice(from)}’den başlayan fiyatlarla · Ücretsiz kargo · Kapıda ödeme`;
  return <span className="line-clamp-1" suppressHydrationWarning>{text}</span>;
}
