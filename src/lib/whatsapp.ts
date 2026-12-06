import { formatPrice } from "./format";
import { COLOR_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, PAYMENT_LABEL, type Color, type Heel, type MatType, type Pattern, type Payment } from "./pricing";

export function whatsappUrl(number: string, text?: string) {
  const n = number.replace(/\D/g, "");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export type MessageLine = {
  vehicle: string;
  name: string;
  pattern: Pattern | null;
  color: Color;
  heel: Heel;
  mat: MatType;
  quantity: number;
  url: string;
};

/** Sipariş mesajı (her ürün ayrı listelenir). IBAN bilgisi WhatsApp üzerinden iletilir; mesajda banka bilgisi yoktur. */
export function orderMessage(o: {
  orderNo?: string | null;
  lines: MessageLine[];
  payment: Payment | null;
  productTotal: number;
  codFee: number;
  total: number;
}) {
  const one = (l: MessageLine) => [
    `Araç: ${l.vehicle}`,
    `Ürün: ${l.name}`,
    `Desen: ${l.pattern ? PATTERN_LABEL[l.pattern] : "-"}`,
    `Renk: ${COLOR_LABEL[l.color]}`,
    `Topukluk: ${l.mat === "halili" ? HEEL_LABEL.metal.replace(" topukluk", "") : HEEL_LABEL[l.heel].replace(" topukluk", "")}`,
    `Paspas tipi: ${MAT_LABEL[l.mat].replace(" EVA", "")}`,
    `Adet: ${l.quantity}`,
  ];
  const blocks = o.lines.map((l, i) => (o.lines.length > 1 ? [`${i + 1}. ürün`, ...one(l)] : one(l)).join("\n"));
  const links = o.lines.map((l) => l.url);
  return [
    "Merhaba, ERZİ CAR üzerinden sipariş oluşturmak istiyorum.",
    "",
    `Sipariş No: ${o.orderNo ?? "Henüz oluşturulmadı"}`,
    "",
    blocks.join("\n\n"),
    "",
    `Ödeme yöntemi: ${o.payment ? (o.payment === "iban" ? "IBAN" : PAYMENT_LABEL.kapida) : "Belirtilecek"}`,
    `Ürün toplamı: ${formatPrice(o.productTotal)}`,
    `Kapıda ödeme farkı: ${formatPrice(o.codFee)}`,
    "Kargo: Ücretsiz",
    `Genel toplam: ${formatPrice(o.total)}`,
    "",
    `Sipariş bağlantısı veya ürün bağlantısı: ${links.join(" , ")}`,
  ].join("\n");
}
