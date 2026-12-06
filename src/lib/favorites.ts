"use client";
import { useSyncExternalStore } from "react";
import { browserClient } from "./supabase/browser";

// Misafir: favoriler bu cihazda (localStorage). Üye: Supabase 'favorites' tablosunda (RLS: yalnızca kendi kayıtları).
// Girişten sonra yerel favoriler hesaba eklenir ve yerel liste temizlenir.
const KEY = "erzi-fav-v1";
const EMPTY = new Set<string>();
let ids: Set<string> = EMPTY;
let userId: string | null = null;
let lastCheck = 0;
let checking: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const readLocal = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 300) : [];
  } catch {
    return [];
  }
};
const writeLocal = (list: string[]) => {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
  } catch {}
};

async function sync() {
  const db = browserClient();
  const { data } = await db.auth.getSession();
  const uid = data.session?.user.id ?? null;
  userId = uid;
  if (!uid) {
    ids = new Set(readLocal());
    return;
  }
  const local = readLocal();
  if (local.length) {
    const { error } = await db.from("favorites").upsert(local.map((product_id) => ({ product_id })), { onConflict: "user_id,product_id", ignoreDuplicates: true });
    if (!error) writeLocal([]);
  }
  const { data: rows } = await db.from("favorites").select("product_id").limit(300);
  ids = new Set((rows ?? []).map((r) => r.product_id as string));
}

/** Oturum durumunu (en fazla 10 sn'de bir) yeniden okur; giriş/çıkış sonrası listeyi günceller. */
export function refreshFavorites(force = false) {
  if (typeof window === "undefined") return Promise.resolve();
  if (!force && (checking || Date.now() - lastCheck < 10000)) return checking ?? Promise.resolve();
  lastCheck = Date.now();
  checking = sync().finally(() => {
    checking = null;
    emit();
  });
  return checking;
}

export async function toggleFavorite(productId: string) {
  await refreshFavorites();
  const on = !ids.has(productId);
  const next = new Set(ids);
  if (on) next.add(productId);
  else next.delete(productId);
  ids = next;
  emit();
  if (userId) {
    const db = browserClient();
    const { error } = on ? await db.from("favorites").insert({ product_id: productId }) : await db.from("favorites").delete().eq("product_id", productId);
    if (error && error.code !== "23505") {
      await refreshFavorites(true); // geri al
    }
  } else {
    writeLocal([...next]);
  }
  navigator.vibrate?.(8);
}

function subscribe(l: () => void) {
  listeners.add(l);
  refreshFavorites();
  return () => listeners.delete(l);
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, () => ids, () => EMPTY);
}
