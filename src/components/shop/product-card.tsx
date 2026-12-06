import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/lib/types";
import { discountPercent, isInStock } from "@/lib/format";
import { MatArt } from "./mat-art";
import { Price } from "./price";

function vehicleOf(name: string) {
  const m = name.match(/^(.*?\))/);
  return m ? m[1] : name.split(" ").slice(0, 3).join(" ");
}

export function ProductCard({ p, priority = false, sizes = "(min-width:1024px) 280px, (min-width:640px) 33vw, 50vw" }: { p: ProductCardData; priority?: boolean; sizes?: string }) {
  const pct = discountPercent(p.price, p.compare_at_price);
  const stock = isInStock(p.stock);
  return (
    <Link href={`/urun/${p.slug}`} className="group block" prefetch={false}>
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] bg-surface">
        {p.image ? (
          <Image
            src={p.image.url}
            alt={p.image.alt || p.name}
            fill
            sizes={sizes}
            priority={priority}
            className="object-cover transition-transform duration-500 ease-[var(--ease-apple)] group-hover:scale-[1.03]"
          />
        ) : (
          <MatArt label={vehicleOf(p.name)} className="transition-transform duration-500 group-hover:scale-[1.02]" />
        )}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {pct > 0 ? <span className="rounded-full bg-sale px-2.5 py-1 text-[11px] font-semibold text-white">%{pct}</span> : null}
          {p.is_bestseller ? <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur">Çok satan</span> : null}
        </div>
        {!stock ? <span className="absolute right-3 bottom-3 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-medium text-white">Tükendi</span> : null}
      </div>
      <div className="px-1 pt-3">
        <h3 className="line-clamp-2 min-h-[2.6em] text-[14px] leading-[1.3] font-medium text-ink sm:text-[15px]">{p.name}</h3>
        <div className="mt-1.5">
          <Price price={p.price} compareAt={p.compare_at_price} />
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="skeleton aspect-square !rounded-[var(--radius-card)]" />
      <div className="px-1 pt-3">
        <div className="skeleton h-4 w-[90%]" />
        <div className="skeleton mt-2 h-4 w-[60%]" />
        <div className="skeleton mt-3 h-4 w-[35%]" />
      </div>
    </div>
  );
}

export function ProductGrid({ items, priorityCount = 0 }: { items: ProductCardData[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4" role="status" aria-label="Ürünler yükleniyor">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
