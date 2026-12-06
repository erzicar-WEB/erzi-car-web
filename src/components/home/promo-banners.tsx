import Link from "next/link";
import type { Banner } from "@/lib/types";
import { SkeletonImage } from "../ui/skeleton-image";

/** Kampanya kartları: görsel çerçeveyi doldurur (oran korunur, esneme yok), metin üstte okunaklı katman üzerinde. */
export function PromoBanners({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section className="py-6">
      <div className="container-x grid gap-3 sm:grid-cols-2 sm:gap-4">
        {banners.map((b) => {
          const dark = b.theme === "dark";
          // Açık tema: metin üstte, ürün görseli altında tamamı görünür (kırpılmaz). Koyu tema: görsel kartı doldurur.
          const contained = Boolean(b.image_url) && !dark;
          const text = (
            <>
              {b.eyebrow ? <p className={`text-[14px] font-semibold ${dark ? "text-white/80" : "text-brand"}`}>{b.eyebrow}</p> : null}
              <h3 className="mt-1 text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{b.title}</h3>
              {b.subtitle ? <p className={`mt-2 max-w-[34ch] text-[15px] ${dark ? "text-white/85" : "text-ink/70"}`}>{b.subtitle}</p> : null}
              {b.cta_label ? <span className={`link-arrow mt-4 ${dark ? "!text-white" : ""}`}>{b.cta_label} ›</span> : null}
            </>
          );
          const body = contained ? (
            <div className="flex aspect-[4/5] flex-col items-center overflow-hidden rounded-[var(--radius-xl2)] border border-line bg-white px-6 pt-10 text-center text-ink sm:aspect-[5/6] lg:aspect-square">
              {text}
              <div className="relative mt-4 w-full flex-1">
                <SkeletonImage
                  src={b.image_url!}
                  alt={b.title}
                  loading="lazy"
                  sizes="(min-width:1280px) 600px, (min-width:640px) 50vw, 100vw"
                  className="object-contain object-center"
                />
              </div>
            </div>
          ) : (
            <div
              className={`relative isolate flex flex-col items-center overflow-hidden rounded-[var(--radius-xl2)] px-6 pt-10 text-center ${
                b.image_url ? "aspect-[4/5] sm:aspect-[5/6] lg:aspect-square" : "min-h-[340px]"
              } ${dark ? "bg-ink text-white" : "bg-surface text-ink"}`}
            >
              {b.image_url ? (
                <>
                  <SkeletonImage
                    src={b.image_url}
                    alt={b.title}
                    loading="lazy"
                    sizes="(min-width:1280px) 600px, (min-width:640px) 50vw, 100vw"
                    className="-z-10 object-cover object-center"
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 top-0 -z-10 h-1/2 ${dark ? "bg-gradient-to-b from-black/65 to-transparent" : "bg-gradient-to-b from-white/80 to-transparent"}`}
                  />
                </>
              ) : null}
              {text}
            </div>
          );
          return b.cta_url ? (
            <Link key={b.id} href={b.cta_url} className="block transition-transform active:scale-[0.99]">
              {body}
            </Link>
          ) : (
            <div key={b.id}>{body}</div>
          );
        })}
      </div>
    </section>
  );
}
