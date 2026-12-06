// Fiyat kuralları — tek kaynak. Değerler site_settings ('pricing', 'campaign') tablosundan gelir.
// Ekranda gösterim için kullanılır; siparişte tutar her zaman sunucuda (quote_cart / create_order) hesaplanır.

export type Pattern = "cizgili" | "diamond" | "pirinc" | "parlak";
export type Color = "siyah" | "bej";
export type Heel = "plastik" | "metal";
export type MatType = "standart" | "halili";
export type Payment = "iban" | "kapida";

export type PricingSettings = { standard: number; metal_add: number; carpet: number; cod_fee: number };
export type CampaignSettings = {
  name: string;
  amount: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  /** İndirim öncesi 30 günlük en düşük fiyat doğrulandı mı? Doğrulanmadıysa indirim iddiası/üstü çizili fiyat gösterilmez. */
  history_verified: boolean;
};

export const DEFAULT_PRICING: PricingSettings = { standard: 4700, metal_add: 100, carpet: 5900, cod_fee: 100 };
export const DEFAULT_CAMPAIGN: CampaignSettings = { name: "", amount: 0, starts_at: null, ends_at: null, active: false, history_verified: false };

export const PATTERN_LABEL: Record<Pattern, string> = { cizgili: "Çizgili", diamond: "Diamond", pirinc: "Pirinç Desen", parlak: "Parlak" };
export const COLOR_LABEL: Record<Color, string> = { siyah: "Siyah", bej: "Bej" };
export const COLOR_HEX: Record<Color, string> = { siyah: "#1d1d1f", bej: "#cdb48f" };
export const HEEL_LABEL: Record<Heel, string> = { plastik: "Plastik topukluk", metal: "Metal topukluk" };
export const MAT_LABEL: Record<MatType, string> = { standart: "Standart EVA", halili: "Halılı EVA" };
export const PAYMENT_LABEL: Record<Payment, string> = { iban: "IBAN / Havale / EFT", kapida: "Kapıda ödeme" };

export type Options = { color: Color; heel: Heel; mat: MatType };
type Priced = { custom_price?: number | null };

export function campaignActive(c: CampaignSettings | undefined, now = Date.now()): boolean {
  if (!c?.active || !(c.amount > 0)) return false;
  if (c.starts_at && now < Date.parse(c.starts_at)) return false;
  if (c.ends_at && now > Date.parse(c.ends_at)) return false;
  return true;
}

/** Bir setin normal fiyatı, kampanya indirimi ve geçerli fiyatı (kapıda ödeme farkı hariç). */
export function unitPrice(p: Priced, o: Options, pricing: PricingSettings, campaign?: CampaignSettings, now = Date.now()) {
  const normal =
    o.mat === "halili"
      ? pricing.carpet // halılı ürünler zaten metal topukludur; ayrıca fark eklenmez
      : (p.custom_price ?? pricing.standard) + (o.heel === "metal" ? pricing.metal_add : 0);
  const discount = campaignActive(campaign, now) ? Math.min(campaign!.amount, normal) : 0;
  return { normal, discount, price: normal - discount };
}

export function codFee(payment: Payment, pricing: PricingSettings) {
  return payment === "kapida" ? pricing.cod_fee : 0;
}

/** Ürün kartı/liste için başlangıç fiyatı (standart, plastik topuk; yalnızca halılı ise halılı). */
export function startingPrice(p: Priced & { mat_types?: MatType[] }, pricing: PricingSettings, campaign?: CampaignSettings, now = Date.now()) {
  const mat: MatType = p.mat_types && !p.mat_types.includes("standart") ? "halili" : "standart";
  return unitPrice(p, { color: "siyah", heel: "plastik", mat }, pricing, campaign, now);
}

/** Desene göre doğrulanmış ürün özellikleri (Diamond ifadesi yalnızca Diamond ürünlerde). */
export function featureList(pattern: Pattern | null, mats: MatType[]) {
  if (!pattern) return [];
  return [
    { label: "Yapı", value: "8D tam havuzlu" },
    { label: "Desen", value: PATTERN_LABEL[pattern] },
    { label: "Malzeme", value: mats.includes("halili") ? "EVA (halılı seçenekli)" : "EVA" },
    { label: "Kalınlık", value: "7 mm" },
    { label: "Dayanıklılık", value: "Suya, çamura ve kara dayanıklı" },
    { label: "Temizlik", value: "Kolayca yıkanır ve temizlenir" },
    { label: "Kullanım", value: "Dört mevsim" },
    { label: "Uyum", value: "Araca özel kalıp, birebir ölçü" },
    { label: "Kargo", value: "Türkiye geneli ücretsiz" },
  ];
}
