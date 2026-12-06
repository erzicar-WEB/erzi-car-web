// Sipariş durumu ve ödeme durumu ayrı yönetilir.
export const ORDER_STATUS_LABEL: Record<string, string> = {
  new: "Alındı",
  confirmed: "Onaylandı",
  paid: "Ödeme alındı",
  shipped: "Kargoda",
  delivered: "Teslim edildi",
  cancelled: "İptal edildi",
};
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  bekliyor: "Ödeme bekleniyor",
  alindi: "Ödeme alındı",
  iade: "İade edildi",
  basarisiz: "Ödeme başarısız",
  iptal: "Ödeme iptal edildi",
};
export const ORDER_STEPS = ["new", "confirmed", "shipped", "delivered"] as const;
