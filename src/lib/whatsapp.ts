import { formatPrice } from "./format";
import { COLOR_LABEL, DELIVERY_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, type Color, type Delivery, type Heel, type MatType, type Pattern } from "./pricing";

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
  delivery: Delivery | null;
  productTotal: number;
  pickupDiscount: number;
  total: number;
  /** Depodan teslimde depo adresi ve harita bağlantısı mesaja eklenir. */
  pickup?: { address: string; maps: string };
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
    "Ödeme yöntemi: Havale / EFT",
    `Teslimat: ${o.delivery ? DELIVERY_LABEL[o.delivery] : "Belirtilecek"}`,
    `Ürün toplamı: ${formatPrice(o.productTotal)}`,
    ...(o.delivery === "depo" ? [`Depodan teslim indirimi: -${formatPrice(o.pickupDiscount)}`] : ["Kargo: Ücretsiz"]),
    `Genel toplam: ${formatPrice(o.total)}`,
    "",
    ...(o.delivery === "depo" && o.pickup ? [`Depo adresi: ${o.pickup.address}`, ...(o.pickup.maps ? [`Konum: ${o.pickup.maps}`] : []), ""] : []),
    `Sipariş bağlantısı veya ürün bağlantısı: ${links.join(" , ")}`,
  ].join("\n");
}

/** Yönetici → müşteri: sipariş numarası, tutar ve (depodan teslimde) depo konumu. */
export function customerMessage(o: { name: string; orderNo: string; total: number; delivery: Delivery; pickup?: { address: string; maps: string } }) {
  return [
    `Merhaba ${o.name.split(" ")[0]}, ERZİ Oto Aksesuar'dan yazıyoruz.`,
    `${o.orderNo} numaralı siparişiniz alındı. Tutar: ${formatPrice(o.total)} (Havale / EFT).`,
    ...(o.delivery === "depo" && o.pickup
      ? ["", "Siparişinizi depomuzdan teslim alabilirsiniz.", `Adres: ${o.pickup.address}`, ...(o.pickup.maps ? [`Konum: ${o.pickup.maps}`] : [])]
      : ["", "Siparişiniz kargoya verildiğinde bilgilendireceğiz."]),
    "",
    "Sorularınız için bu numaradan bize yazabilirsiniz.",
  ].join("\n");
}
