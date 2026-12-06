import Image from "next/image";
import Link from "next/link";
import { getCollections } from "@/lib/data";
import { MatArt } from "../shop/mat-art";
import { ChevronRight } from "../ui/icons";

export async function Collections() {
  const list = await getCollections();
  if (!list.length) return null;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="koleksiyonlar">
      <div className="container-x">
        <h2 id="koleksiyonlar" className="section-title mb-6 sm:mb-8">Koleksiyonlar</h2>
        <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0 lg:grid-cols-5">
          {list.map((c) => (
            <Link key={c.key} href={c.href} className="group w-[42vw] max-w-[200px] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-surface">
                {c.image ? (
                  <Image src={c.image} alt={c.title} fill sizes="(min-width:1024px) 220px, 42vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <MatArt label={c.title} />
                )}
              </div>
              <div className="mt-3 flex items-center justify-between px-1">
                <div>
                  <h3 className="text-[15px] font-semibold">{c.title}</h3>
                  <p className="text-[13px] text-muted">{c.count} ürün</p>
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

export function CollectionsSkeleton() {
  return (
    <div className="container-x py-10 sm:py-14" aria-hidden>
      <div className="skeleton mb-6 h-8 w-48" />
      <div className="flex gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton aspect-[4/5] w-[42vw] max-w-[200px]" />)}</div>
    </div>
  );
}
