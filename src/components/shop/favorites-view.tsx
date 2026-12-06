"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { favoriteCards } from "@/app/actions/shop";
import { useFavorites } from "@/lib/favorites";
import type { ProductCardData } from "@/lib/types";
import { ProductGrid, ProductGridSkeleton } from "./product-card";

export function FavoritesView() {
  const favs = useFavorites();
  const [items, setItems] = useState<ProductCardData[] | null>(null);
  const key = [...favs].sort().join(",");

  useEffect(() => {
    let live = true;
    if (!key) {
      const t = setTimeout(() => live && setItems([]), 600); // oturum kontrolü bitene kadar iskelet
      return () => { live = false; clearTimeout(t); };
    }
    favoriteCards(key.split(",")).then((r) => live && setItems(r));
    return () => { live = false; };
  }, [key]);

  // Favoriden çıkarılan ürün anında listeden düşer.
  const shown = items?.filter((p) => favs.has(p.id)) ?? null;
  if (shown === null) return <div className="mt-6"><ProductGridSkeleton count={4} /></div>;
  if (!shown.length) {
    return (
      <div className="mt-6 rounded-[var(--radius-card)] bg-surface p-8 text-center">
        <p className="text-[15.5px]">Henüz favori ürününüz yok.</p>
        <p className="mt-1 text-[14px] text-muted-2">Ürünlerdeki kalp simgesine dokunarak favorilere ekleyebilirsiniz.</p>
        <Link href="/urunler" className="btn-primary mt-5 inline-flex h-11 px-6">Ürünlere göz at</Link>
      </div>
    );
  }
  return (
    <div className="mt-6">
      <p className="mb-4 text-[14px] text-muted-2">{shown.length} ürün</p>
      <ProductGrid items={shown} />
    </div>
  );
}
