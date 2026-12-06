import Link from "next/link";
import type { Review } from "@/lib/types";
import { Stars } from "../shop/stars";

/** Yalnızca yönetici onaylı gerçek müşteri yorumlarını gösterir; yoksa bölüm hiç görünmez. */
export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null;
  return (
    <section className="py-12 sm:py-16" aria-labelledby="yorumlar">
      <div className="container-x">
        <h2 id="yorumlar" className="section-title mb-8">Müşterilerimiz ne diyor?</h2>
        <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-3">
          {reviews.map((r) => (
            <figure key={r.id} className="w-[80vw] max-w-[340px] shrink-0 snap-start rounded-[var(--radius-card)] bg-surface p-6 sm:w-auto sm:max-w-none">
              <Stars value={r.rating} />
              <blockquote className="mt-3 text-[15px] leading-relaxed text-ink/85">“{r.comment}”</blockquote>
              <figcaption className="mt-4 text-[13px] text-muted">
                <span className="font-semibold text-ink">{r.author_name}</span>
                {r.product ? (
                  <>
                    {" · "}
                    <Link href={`/urun/${r.product.slug}`} className="hover:text-brand">{r.product.name}</Link>
                  </>
                ) : null}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
