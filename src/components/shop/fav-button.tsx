"use client";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { HeartIcon } from "../ui/icons";

export function FavButton({ productId, name, variant = "card" }: { productId: string; name: string; variant?: "card" | "detail" }) {
  const favs = useFavorites();
  const on = favs.has(productId);
  const label = on ? `${name} favorilerden çıkar` : `${name} favorilere ekle`;
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(productId);
  };
  if (variant === "detail") {
    return (
      <button onClick={onClick} aria-pressed={on} aria-label={label} className={`btn-ghost h-12 w-12 shrink-0 !p-0 ${on ? "text-sale" : ""}`}>
        <HeartIcon size={22} filled={on} />
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      className={`absolute top-2.5 right-2.5 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition active:scale-90 ${on ? "text-sale" : "text-ink/70 hover:text-ink"}`}
    >
      <HeartIcon size={19} filled={on} />
    </button>
  );
}
