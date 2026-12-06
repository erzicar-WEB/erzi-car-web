"use client";
import { createContext, useContext, useState } from "react";
import type { Color, Heel, MatType } from "@/lib/pricing";

export type Selection = { color: Color; heel: Heel; mat: MatType };
type Ctx = { sel: Selection; setSel: (s: Selection) => void };
const VariantContext = createContext<Ctx | null>(null);

/** Ürün sayfasında galeri ve satın alma kutusunun ortak seçimi (renk / topukluk / paspas tipi). */
export function VariantProvider({ initial, children }: { initial: Selection; children: React.ReactNode }) {
  const [sel, setSel] = useState(initial);
  return <VariantContext.Provider value={{ sel, setSel }}>{children}</VariantContext.Provider>;
}

export function useVariant() {
  return useContext(VariantContext);
}
