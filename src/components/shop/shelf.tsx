import Link from "next/link";
import type { ProductCardData } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "./product-card";
import { ChevronRight } from "../ui/icons";

/** Mobilde yatay kaydırmalı, masaüstünde 4 sütun ürün rafı. */
export function Shelf({ title, href, items, eyebrow }: { title: string; href?: string; items: ProductCardData[]; eyebrow?: string }) {
  if (!items.length) return null;
  return (
    <section className="py-10 sm:py-14">
      <div className="container-x">
        <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
          <div>
            {eyebrow ? <p className="eyebrow mb-1.5">{eyebrow}</p> : null}
            <h2 className="section-title">{title}</h2>
          </div>
          {href ? (
            <Link href={href} className="link-arrow shrink-0">
              Tümü <ChevronRight size={16} />
            </Link>
          ) : null}
        </div>
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 sm:mx-auto sm:grid sm:max-w-[1200px] sm:px-6 lg:px-8 sm:grid-cols-3 sm:gap-5 sm:overflow-visible lg:grid-cols-4">
        {items.slice(0, 8).map((p) => (
          <div key={p.id} className="w-[44vw] max-w-[220px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <ProductCard p={p} sizes="(min-width:1024px) 280px, (min-width:640px) 33vw, 44vw" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ShelfSkeleton() {
  return (
    <section className="py-10 sm:py-14" aria-hidden>
      <div className="container-x">
        <div className="skeleton mb-7 h-9 w-56" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={i > 1 ? "hidden sm:block" : ""}>
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
