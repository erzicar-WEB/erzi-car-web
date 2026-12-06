"use server";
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

export type OrderInput = {
  name: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  note: string;
  items: { product_id: string; variant_id: string | null; quantity: number }[];
};

export async function createOrder(input: OrderInput): Promise<ActionResult<{ orderNo: string; total: number }>> {
  const db = publicClient();
  if (!db) return { ok: false, error: "Sipariş sistemi şu anda kullanılamıyor. Lütfen WhatsApp’tan yazın." };
  const { data, error } = await db.rpc("create_order", {
    p_customer_name: input.name,
    p_phone: input.phone,
    p_city: input.city,
    p_district: input.district,
    p_address: input.address,
    p_note: input.note,
    p_items: input.items.slice(0, 30),
  });
  if (error) {
    const msg = error.message?.replace(/^.*?:\s*/, "") ?? "";
    return { ok: false, error: msg && msg.length < 120 ? msg : "Sipariş oluşturulamadı. Lütfen tekrar deneyin." };
  }
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, data: { orderNo: row.out_order_no, total: Number(row.out_total) } };
}
