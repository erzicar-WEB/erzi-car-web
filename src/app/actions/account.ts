"use server";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { TAGS } from "@/lib/data";
import { getCustomer, requireCustomer, safeNext } from "@/lib/customer";
import { SITE_URL } from "@/lib/supabase/env";
import { serverClient } from "@/lib/supabase/server";
import { isValidLocation } from "@/lib/tr-locations";

export type FormState = { ok: boolean; message: string } | null;
const fail = (message: string): FormState => ({ ok: false, message });
const str = (f: FormData, k: string, n = 200) => String(f.get(k) ?? "").trim().slice(0, n);

async function origin() {
  const h = await headers();
  const o = h.get("origin");
  return o && /^https?:\/\/[^/]+$/.test(o) ? o : SITE_URL;
}

function passwordProblem(p: string) {
  if (p.length < 8) return "Şifre en az 8 karakter olmalı.";
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(p) || !/\d/.test(p)) return "Şifre en az bir harf ve bir rakam içermeli.";
  return null;
}

function authMessage(msg: string | undefined) {
  const m = (msg ?? "").toLowerCase();
  if (m.includes("invalid login")) return "E-posta veya şifre hatalı.";
  if (m.includes("email not confirmed")) return "E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzdaki bağlantıya tıklayın.";
  if (m.includes("rate limit") || m.includes("too many")) return "Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "Şu anda yeni üyelik alınamıyor.";
  if (m.includes("same password") || m.includes("should be different")) return "Yeni şifre eskisinden farklı olmalı.";
  if (m.includes("weak") || m.includes("password should")) return "Şifre yeterince güçlü değil.";
  return "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
}

// ───────── Kayıt / giriş ─────────
export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true, message: "" }; // bot tuzağı
  const first_name = str(f, "first_name", 60);
  const last_name = str(f, "last_name", 60);
  const phone = str(f, "phone", 30);
  const email = str(f, "email", 120).toLowerCase();
  const password = String(f.get("password") ?? "");
  if (first_name.length < 2 || last_name.length < 2) return fail("Ad ve soyadınızı yazın.");
  if (phone && phone.replace(/\D/g, "").length < 10) return fail("Geçerli bir telefon numarası yazın.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Geçerli bir e-posta adresi yazın.");
  const pw = passwordProblem(password);
  if (pw) return fail(pw);
  if (password !== String(f.get("password2") ?? "")) return fail("Şifreler aynı değil.");
  if (f.get("kvkk") !== "on") return fail("Devam etmek için üyelik ve KVKK aydınlatma metnini onaylayın.");
  const db = await serverClient();
  const { error } = await db.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/auth/callback?next=/hesabim`, data: { first_name, last_name, phone: phone || null, kvkk: "true" } },
  });
  if (error) return fail(authMessage(error.message));
  // Var olan e-postalar için de aynı yanıt verilir (hesap varlığı açığa çıkmaz).
  return { ok: true, message: `${email} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra giriş yapabilirsiniz.` };
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email", 120).toLowerCase();
  const password = String(f.get("password") ?? "");
  if (!email || !password) return fail("E-posta ve şifrenizi yazın.");
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return fail(authMessage(error.message));
  redirect(safeNext(f.get("next")));
}

export async function resendConfirmation(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email", 120).toLowerCase();
  if (!email) return fail("E-posta adresinizi yazın.");
  const db = await serverClient();
  await db.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${await origin()}/auth/callback?next=/hesabim` } });
  return { ok: true, message: "Hesap varsa doğrulama bağlantısı yeniden gönderildi." };
}

export async function forgotPassword(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email", 120).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Geçerli bir e-posta adresi yazın.");
  const db = await serverClient();
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/sifre-yenile` });
  if (error && /rate|too many/i.test(error.message)) return fail(authMessage(error.message));
  return { ok: true, message: "Bu e-postaya kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderildi." };
}

/** Şifre yenileme bağlantısından gelen veya hesap ayarlarından şifre değiştiren kullanıcı. */
export async function updatePassword(_: FormState, f: FormData): Promise<FormState> {
  const { db, user } = await getCustomer();
  if (!user) return fail("Oturumunuzun süresi doldu. Lütfen şifre yenileme bağlantısını tekrar isteyin.");
  const password = String(f.get("password") ?? "");
  const pw = passwordProblem(password);
  if (pw) return fail(pw);
  if (password !== String(f.get("password2") ?? "")) return fail("Şifreler aynı değil.");
  const { error } = await db.auth.updateUser({ password });
  if (error) return fail(authMessage(error.message));
  return { ok: true, message: "Şifreniz güncellendi." };
}

export async function signOutCustomer() {
  const db = await serverClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/");
}

// ───────── Profil / hesap ─────────
export async function updateProfile(_: FormState, f: FormData): Promise<FormState> {
  const { db, user } = await requireCustomer();
  const first_name = str(f, "first_name", 60);
  const last_name = str(f, "last_name", 60);
  const phone = str(f, "phone", 30);
  if (first_name.length < 2 || last_name.length < 2) return fail("Ad ve soyadınızı yazın.");
  if (phone && phone.replace(/\D/g, "").length < 10) return fail("Geçerli bir telefon numarası yazın.");
  const { error } = await db.from("customers").update({ first_name, last_name, phone: phone || null }).eq("id", user.id);
  if (error) return fail("Profil kaydedilemedi.");
  return { ok: true, message: "Profiliniz güncellendi." };
}

export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireCustomer();
  if (str(f, "confirm", 10).toLocaleUpperCase("tr") !== "SİL") return fail("Onaylamak için kutuya SİL yazın.");
  const { error } = await db.rpc("delete_my_account");
  if (error) return fail(error.message.includes("Yönetici") ? "Yönetici hesabı buradan silinemez." : "Hesap silinemedi. Lütfen bizimle iletişime geçin.");
  await db.auth.signOut({ scope: "local" });
  redirect("/?hesap=silindi");
}

// ───────── Adresler ─────────
export type AddressInput = {
  id?: string;
  title: string;
  full_name: string;
  phone: string;
  city: string;
  district: string;
  neighborhood: string;
  street: string;
  building_no: string;
  apartment_no: string;
  address_note: string;
  is_default: boolean;
};

export async function saveAddress(a: AddressInput): Promise<FormState> {
  const { db, user } = await requireCustomer("/hesabim/adresler");
  if (!isValidLocation(a.city, a.district)) return fail("Listeden geçerli bir il ve ilçe seçin.");
  const s = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  const row = {
    title: s(a.title, 40) || "Adresim",
    full_name: s(a.full_name, 100),
    phone: s(a.phone, 30),
    city: a.city,
    district: a.district,
    neighborhood: s(a.neighborhood, 100),
    street: s(a.street, 150),
    building_no: s(a.building_no, 20) || null,
    apartment_no: s(a.apartment_no, 20) || null,
    address_note: s(a.address_note, 300) || null,
    is_default: !!a.is_default,
  };
  if (row.full_name.length < 3) return fail("Alıcı adını yazın.");
  if (row.phone.replace(/\D/g, "").length < 10) return fail("Geçerli bir telefon yazın.");
  if (row.neighborhood.length < 2 || row.street.length < 2) return fail("Mahalle ve cadde/sokak bilgisini yazın.");
  if (row.is_default) await db.from("customer_addresses").update({ is_default: false }).eq("user_id", user.id);
  const { error } = a.id ? await db.from("customer_addresses").update(row).eq("id", a.id) : await db.from("customer_addresses").insert(row);
  if (error) return fail(error.message.includes("20 adres") ? "En fazla 20 adres kaydedilebilir." : "Adres kaydedilemedi.");
  return { ok: true, message: "Adres kaydedildi." };
}

export async function deleteAddress(id: string): Promise<FormState> {
  const { db } = await requireCustomer("/hesabim/adresler");
  const { error } = await db.from("customer_addresses").delete().eq("id", id);
  return error ? fail("Adres silinemedi.") : { ok: true, message: "Adres silindi." };
}

// ───────── Değerlendirmeler ─────────
export async function deleteMyReview(id: string): Promise<FormState> {
  const { db, user } = await requireCustomer("/hesabim/degerlendirmeler");
  const { data } = await db.from("reviews").select("photo_path").eq("id", id).eq("user_id", user.id).maybeSingle();
  const { error } = await db.from("reviews").delete().eq("id", id).eq("user_id", user.id);
  if (error) return fail("Değerlendirme silinemedi.");
  if (data?.photo_path) {
    await db.storage.from("review-photos").remove([data.photo_path]);
    await db.storage.from("review-photos-public").remove([`${user.id}/${id}.webp`]);
  }
  updateTag(TAGS.reviews);
  return { ok: true, message: "Değerlendirme silindi." };
}
