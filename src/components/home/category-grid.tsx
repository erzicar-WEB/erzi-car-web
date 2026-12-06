import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/types";
import { MatArt } from "../shop/mat-art";
import { ChevronRight } from "../ui/icons";

export function CategoryGrid({ categories }: { categories: Category[] }) {
  const list = categories.filter((c) => c.parent_id && (c.product_count ?? 0) > 0);
  if (!list.length) return null;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="kategoriler">
      <div className="container-x">
        <h2 id="kategoriler" className="section-title mb-6 sm:mb-8">Kategoriler</h2>
        <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0 lg:grid-cols-5">
          {list.map((c) => (
            <Link key={c.id} href={`/kategori/${c.slug}`} className="group w-[42vw] max-w-[200px] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-surface">
                {c.image_url ? (
                  <Image src={c.image_url} alt="" fill sizes="(min-width:1024px) 220px, 42vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <MatArt />
                )}
              </div>
              <div className="mt-3 flex items-center justify-between px-1">
                <div>
                  <h3 className="text-[15px] font-semibold">{c.name}</h3>
                  <p className="text-[13px] text-muted">{c.product_count} ürün</p>
                </div>
                <ChevronRight size={18} className="text-muted transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
