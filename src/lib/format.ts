const tl = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function formatPrice(v: number | string | null | undefined) {
  if (v === null || v === undefined) return "";
  return tl.format(Number(v));
}

export function discountPercent(price: number, compareAt: number | null | undefined) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

export function isInStock(stock: number | null | undefined) {
  return stock === null || stock === undefined || stock > 0;
}

export function formatDate(d: string | Date) {
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
}

export function yearsLabel(from: number | null, to: number | null) {
  if (!from && !to) return "";
  if (from && to && from === to) return String(from);
  if (from && !to) return `${from}–`;
  if (!from && to) return `–${to}`;
  return `${from}–${to}`;
}
