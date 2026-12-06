import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "./supabase/server";

/** Oturumu ve yönetici yetkisini doğrular; yetkisiz kullanıcıyı giriş sayfasına gönderir. */
export async function requireAdmin() {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/admin/giris");
  const { data: admin } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) redirect("/admin/giris?hata=yetki");
  return { db, user: data.user };
}
