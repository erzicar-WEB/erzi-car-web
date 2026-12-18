// Ödeme sağlayıcı soyutlaması. Yeni siparişlerde yalnızca IBAN / Havale / EFT; "cod" eski siparişler için.
// İleride iyzico/PayTR eklenirken:
//  • Kart verisi asla bu siteden geçmez/saklanmaz; sağlayıcının barındırdığı ödeme sayfası veya iframe kullanılır.
//  • Gizli anahtarlar yalnızca sunucu ortam değişkeninde tutulur (NEXT_PUBLIC_ önekiyle değil).
//  • Sonuç yalnızca sağlayıcının imzalı sunucu bildirimiyle (webhook/callback) doğrulanır; tarayıcı yönlendirmesine güvenilmez.
//  • Bildirim, `payments` satırını (provider, provider_ref, status, raw) günceller; `orders.payment_status` buradan türetilir.
//    Sipariş durumu (orders.status: hazırlanıyor/kargoda…) ödeme durumundan ayrıdır.

export type PaymentProviderId = "manual_iban" | "cod" | "iyzico" | "paytr";
export type PaymentRecordStatus = "pending" | "succeeded" | "failed" | "refunded" | "cancelled";
/** orders.payment_status (panelde gösterilen Türkçe durum) ↔ payments.status */
export const ORDER_PAYMENT_STATUS = ["bekliyor", "alindi", "iade", "basarisiz", "iptal"] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUS)[number];
export const RECORD_TO_ORDER: Record<PaymentRecordStatus, OrderPaymentStatus> = {
  pending: "bekliyor", succeeded: "alindi", refunded: "iade", failed: "basarisiz", cancelled: "iptal",
};
export const PROVIDER_LABEL: Record<PaymentProviderId, string> = {
  manual_iban: "IBAN / Havale / EFT", cod: "Kapıda ödeme", iyzico: "Kart (iyzico)", paytr: "Kart (PayTR)",
};

export type StartPaymentResult =
  | { kind: "manual"; instructions: "whatsapp" } // müşteri WhatsApp'tan IBAN/teslimat bilgisi alır
  | { kind: "redirect"; url: string }; // sağlayıcının güvenli ödeme sayfası

export interface PaymentProvider {
  id: PaymentProviderId;
  /** Sipariş oluşturulduktan sonra ödeme başlatır. Kart bilgisi parametre olarak ASLA alınmaz. */
  start(order: { id: string; order_no: string; total: number }): Promise<StartPaymentResult>;
  /** Sağlayıcı bildirimini imzasıyla doğrular; doğrulanamazsa null döner. */
  verifyCallback?(body: unknown, headers: Headers): Promise<{ provider_ref: string; order_no: string; status: PaymentRecordStatus } | null>;
}

const manual = (id: "manual_iban" | "cod"): PaymentProvider => ({
  id,
  async start() {
    return { kind: "manual", instructions: "whatsapp" };
  },
});

/** Etkin sağlayıcılar. Kart sağlayıcısı eklenene kadar yalnızca manuel yöntemler döner. */
export const PROVIDERS: Partial<Record<PaymentProviderId, PaymentProvider>> = {
  manual_iban: manual("manual_iban"),
  cod: manual("cod"),
};

export const providerFor = (method: "iban" | "kapida" | "kart"): PaymentProvider | null =>
  method === "iban" ? PROVIDERS.manual_iban! : method === "kapida" ? PROVIDERS.cod! : null;
