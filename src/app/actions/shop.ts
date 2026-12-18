"use server";
import type { Color, Delivery, Heel, MatType, Pattern } from "@/lib/pricing";
import { publicClient } from "@/lib/supabase/public";
import { serverClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidLocation } from "@/lib/tr-locations";
import { getCardsByIds } from "@/lib/data";

export async function favoriteCards(ids: string[]) {
  return getCardsByIds(Array.isArray(ids) ? ids.map(String) : []);
}

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false, error: string };

export async function submitReview(_: unknown, form: FormData): Promise<ActionResult> {
  if (form.get("website")) return { ok: true }; // bot tuzağı
  if (!publicClient()) return { ok: false, error: "Şu anda yorum alınamıyor." };
  // Oturumlu istemci: tetikleyici üyeyi (user_id), doğrulanmış alıcıyı ve fotoğraf sahipliğini sunucuda belirler.
  const db = await serverClient();
  const photo_path = String(form.get("photo_path") ?? "").slice(0, 200) || null;
  const author_name = String(form.get("name") ?? "").trim().slice(0, 60);
  const comment = String(form.get("comment") ?? "").trim().slice(0, 1000);
  const rating = Math.min(5, Math.max(1, Number(form.get("rating")) || 0));
  const product_id = String(form.get("product_id") ?? "") || null;
  if (author_name.length < 2) return { ok: false, error: "Lütfen adınızı yazın." };
  if (comment.length < 5) return { ok: false, error: "Yorumunuz çok kısa." };
  if (!rating) return { ok: false, error: "Lütfen puan verin." };
  const { error } = await db.from("reviews").insert({ author_name, comment, rating, product_id, photo_path, is_approved: false });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Bu ürün için zaten bir değerlendirmeniz var." };
    if (error.message.includes("zaten gönderildi")) return { ok: false, error: "Bu değerlendirme zaten gönderildi." };
    return { ok: false, error: "Yorum gönderilemedi, lütfen tekrar deneyin." };
  }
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
  delivery?: Delivery; pickup_discount?: number;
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

// Veritabanı güncellemesi (0014) henüz uygulanmadıysa yeni fonksiyon bulunamaz; kargo siparişleri eski fonksiyonla sürer.
const missingFn = (e: { code?: string; message?: string } | null) => !!e && (e.code === "PGRST202" || /could not find the function/i.test(e.message ?? ""));
const PICKUP_UNAVAILABLE = "Depodan teslim seçeneği şu anda hazırlanıyor. Lütfen kargo seçin veya WhatsApp’tan yazın.";

/** Sepet tutarını sunucuda hesaplar (fiyatlar istemciden alınmaz). Ödeme yalnızca Havale / EFT. */
export async function quoteCart(items: OrderItemInput[], delivery: Delivery): Promise<ActionResult<Quote>> {
  const db = publicClient();
  if (!db) return { ok: false, error: "Fiyat hesaplanamadı." };
  const d: Delivery = delivery === "depo" ? "depo" : "kargo";
  let { data, error } = await db.rpc("quote_cart", { p_items: cleanItems(items), p_payment: "iban", p_delivery: d });
  if (missingFn(error)) {
    if (d === "depo") return { ok: false, error: PICKUP_UNAVAILABLE };
    ({ data, error } = await db.rpc("quote_cart", { p_items: cleanItems(items), p_payment: "iban" }));
  }
  if (error) return { ok: false, error: rpcError(error.message, "Fiyat hesaplanamadı.") };
  return { ok: true, data: { delivery: d, pickup_discount: 0, ...(data as Quote) } };
}

export type OrderInput = {
  name: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  neighborhood: string;
  street: string;
  building_no: string;
  apartment_no: string;
  address_note: string;
  note: string;
  delivery: Delivery;
  items: OrderItemInput[];
};

export async function createOrder(input: OrderInput): Promise<ActionResult<{ orderNo: string; total: number; quote: Quote }>> {
  if (!isSupabaseConfigured) return { ok: false, error: "Sipariş sistemi şu anda kullanılamıyor. Lütfen WhatsApp’tan yazın." };
  const d: Delivery = input.delivery === "depo" ? "depo" : "kargo";
  if (d === "kargo" && !isValidLocation(input.city, input.district)) return { ok: false, error: "Lütfen listeden geçerli bir il ve ilçe seçin." };
  // Oturumlu istemci: giriş yapmış müşterinin siparişi veritabanında hesabına (auth.uid()) bağlanır.
  const db = await serverClient();
  const s = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  const p_customer = {
      name: s(input.name, 100),
      phone: s(input.phone, 30),
      email: s(input.email, 120),
      city: input.city,
      district: input.district,
      neighborhood: s(input.neighborhood, 100),
      street: s(input.street, 150),
      building_no: s(input.building_no, 20),
      apartment_no: s(input.apartment_no, 20),
      address_note: s(input.address_note, 300),
      note: s(input.note, 500),
  };
  let { data, error } = await db.rpc("create_order", { p_customer, p_items: cleanItems(input.items), p_payment: "iban", p_delivery: d });
  if (missingFn(error)) {
    if (d === "depo") return { ok: false, error: PICKUP_UNAVAILABLE };
    ({ data, error } = await db.rpc("create_order", { p_customer, p_items: cleanItems(input.items), p_payment: "iban" }));
  }
  if (error) return { ok: false, error: rpcError(error.message, "Sipariş oluşturulamadı. Lütfen tekrar deneyin.") };
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, data: { orderNo: row.out_order_no, total: Number(row.out_total), quote: row.out_quote as Quote } };
}
