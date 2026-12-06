import type { Metadata } from "next";
import { FavoritesView } from "@/components/shop/favorites-view";

export const metadata: Metadata = { title: "Favorilerim", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <div className="container-x py-8 sm:py-12">
      <h1 className="text-[28px] font-semibold tracking-tight sm:text-[34px]">Favorilerim</h1>
      <FavoritesView />
    </div>
  );
}
