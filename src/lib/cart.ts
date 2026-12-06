"use client";
import { useSyncExternalStore } from "react";

export type CartItem = {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  variantName: string | null;
  price: number;
  image: string | null;
  quantity: number;
};

const KEY = "erzi-cart-v1";
const EMPTY: CartItem[] = [];
let items: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) items = JSON.parse(raw);
  } catch {
    items = EMPTY;
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      items = e.newValue ? JSON.parse(e.newValue) : EMPTY;
      emit();
    }
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function save(next: CartItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  emit();
}

const lineKey = (i: Pick<CartItem, "productId" | "variantId">) => `${i.productId}:${i.variantId ?? ""}`;

export const cart = {
  add(item: Omit<CartItem, "quantity">, quantity = 1) {
    load();
    const k = lineKey(item);
    const existing = items.find((i) => lineKey(i) === k);
    save(existing ? items.map((i) => (lineKey(i) === k ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i)) : [...items, { ...item, quantity }]);
  },
  setQty(productId: string, variantId: string | null, quantity: number) {
    load();
    const k = lineKey({ productId, variantId });
    save(quantity <= 0 ? items.filter((i) => lineKey(i) !== k) : items.map((i) => (lineKey(i) === k ? { ...i, quantity: Math.min(50, quantity) } : i)));
  },
  remove(productId: string, variantId: string | null) {
    this.setQty(productId, variantId, 0);
  },
  clear() {
    save(EMPTY);
  },
};

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useCart() {
  const list = useSyncExternalStore(
    subscribe,
    () => {
      load();
      return items;
    },
    () => EMPTY
  );
  const count = list.reduce((s, i) => s + i.quantity, 0);
  const total = list.reduce((s, i) => s + i.quantity * i.price, 0);
  return { items: list, count, total };
}
