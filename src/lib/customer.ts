import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "./supabase/server";

/** Oturumdaki kullanıcıyı Supabase Auth sunucusunda doğrular (çerezdeki veriye güvenmez). */
export async function getCustomer() {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  return { db, user: data.user ?? null };
}

/** Müşteri sayfaları için: giriş yoksa giriş sayfasına yönlendirir. Yönetici yetkisi vermez. */
export async function requireCustomer(next = "/hesabim") {
  const { db, user } = await getCustomer();
  if (!user) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return { db, user };
}

/** Yalnızca site içi göreli yolları kabul eder (açık yönlendirme engeli). */
export function safeNext(v: unknown, fallback = "/hesabim") {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") && !s.startsWith("/admin") ? s : fallback;
}
