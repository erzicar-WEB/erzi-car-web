"use server";
import type { Color, Heel, MatType, Pattern, Payment } from "@/lib/pricing";
import { publicClient } from "@/lib/supabase/public";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false, error: string };

export async function submitReview(_: unknown, form: FormData): Promise<ActionResult> {
  if (form.get("website")) return { ok: true }; // bot tuzağı
  const db = publicClient();
  if (!db) return { ok: false, error: "Şu anda yorum alınamıyor." };
  const author_name = String(form.get("name") ?? "").trim().slice(0, 60);
  const comment = String(form.get("comment") ?? "").trim().slice(0, 1000);
  const rating = Math.min(5, Math.max(1, Number(form.get("rating")) || 0));
  const product_id = String(form.get("product_id") ?? "") || null;
  if (author_name.length < 2) return { ok: false, error: "Lütfen adınızı yazın." };
  if (comment.length < 5) return { ok: false, error: "Yorumunuz çok kısa." };
  if (!rating) return { ok: false, error: "Lütfen puan verin." };
  const { error } = await db.from("reviews").insert({ author_name, comment, rating, product_id, is_approved: false });
  if (error) return { ok: false, error: "Yorum gönderilemedi, lütfen tekrar deneyin." };
  return { ok: true };
}

export type OrderItemInput = { product_id: string; quantity: number; color: Color; heel: Heel; mat_type: MatType };

export type QuoteLine = {
  product_id: string; slug: string; name: string; vehicle: string; pattern: Pattern | null;
  color: Color; heel: Heel; mat_type: MatType; quantity: number;
  normal: number; discount: number; unit: number; cod_fee: number; line_total: number;
};
export type Quote = {
  lines: QuoteLine[]; normal_total: number; discount_total: number; subtotal: number;
  cod_fee_total: number; shipping: number; total: number; history_verified: boolean;
};

const cleanItems = (items: OrderItemInput[]) =>
  items.slice(0, 30).map((i) => ({
    product_id: String(i.product_id),
    quantity: Math.max(1, Math.min(50, Math.floor(Number(i.quantity)) || 1)),
    color: i.color === "bej" ? "bej" : "siyah",
    heel: i.heel === "metal" ? "metal" : "plastik",
    mat_type: i.mat_type === "halili" ? "halili" : "standart",
  }));

const rpcError = (msg: string | undefined, fallback: string) => {
  const m = msg?.replace(/^.*?:\s*/, "") ?? "";
  return m && m.length < 140 ? m : fallback;
};

/** Sepet tutarını sunucuda hesaplar (fiyatlar istemciden alınmaz). */
export async function quoteCart(items: OrderItemInput[], payment: Payment): Promise<ActionResult<Quote>> {
  const db = publicClient();
  if (!db) return { ok: false, error: "Fiyat hesaplanamadı." };
  const { data, error } = await db.rpc("quote_cart", { p_items: cleanItems(items), p_payment: payment === "kapida" ? "kapida" : "iban" });
  if (error) return { ok: false, error: rpcError(error.message, "Fiyat hesaplanamadı.") };
  return { ok: true, data: data as Quote };
}

export type OrderInput = {
  name: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  note: string;
  payment: Payment;
  items: OrderItemInput[];
};

export async function createOrder(input: OrderInput): Promise<ActionResult<{ orderNo: string; total: number; quote: Quote }>> {
  const db = publicClient();
  if (!db) return { ok: false, error: "Sipariş sistemi şu anda kullanılamıyor. Lütfen WhatsApp’tan yazın." };
  const { data, error } = await db.rpc("create_order", {
    p_customer_name: input.name,
    p_phone: input.phone,
    p_city: input.city,
    p_district: input.district,
    p_address: input.address,
    p_note: input.note,
    p_items: cleanItems(input.items),
    p_payment: input.payment === "kapida" ? "kapida" : "iban",
  });
  if (error) return { ok: false, error: rpcError(error.message, "Sipariş oluşturulamadı. Lütfen tekrar deneyin.") };
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, data: { orderNo: row.out_order_no, total: Number(row.out_total), quote: row.out_quote as Quote } };
}
