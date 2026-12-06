import Link from "next/link";
import type { Banner } from "@/lib/types";
import { EagleMark } from "../ui/logo";
import { SkeletonImage } from "../ui/skeleton-image";

export function Hero({ banner }: { banner?: Banner }) {
  if (banner?.image_url) {
    const dark = banner.theme === "dark";
    // Görsel kırpılmadan/esnemeden 4:5 çerçevede gösterilir (dikey ürün fotoğrafları için); metin yanında durur.
    return (
      <section className={dark ? "bg-ink text-white" : "bg-white text-ink"}>
        <div className="container-x grid items-center gap-6 pt-8 pb-10 sm:gap-10 lg:min-h-[620px] lg:grid-cols-[1fr_minmax(0,520px)] lg:py-12">
          <div className="text-center lg:text-left">
            {banner.eyebrow ? <p className={`mb-3 text-[15px] font-semibold ${dark ? "text-white/80" : "text-brand"}`}>{banner.eyebrow}</p> : null}
            <h1 className="display-title mx-auto max-w-[16ch] lg:mx-0">{banner.title}</h1>
            {banner.subtitle ? <p className={`mx-auto mt-4 max-w-[40ch] text-[17px] leading-relaxed sm:text-[21px] lg:mx-0 ${dark ? "text-white/85" : "text-ink/70"}`}>{banner.subtitle}</p> : null}
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              {banner.cta_url ? (
                <Link href={banner.cta_url} className="btn-primary h-12 px-7 text-[16px]">
                  {banner.cta_label || "Keşfet"}
                </Link>
              ) : null}
              <Link href="/urunler" className={`btn-ghost h-12 px-7 text-[16px] ${dark ? "bg-white/10 text-white" : "bg-surface"}`}>Tüm Ürünler</Link>
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-[var(--radius-xl2)] sm:max-w-[480px] lg:max-w-none">
            <SkeletonImage
              src={banner.image_url}
              alt={banner.title}
              priority
              fetchPriority="high"
              sizes="(min-width:1024px) 520px, (min-width:640px) 480px, 92vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden bg-surface">
      <EagleMark mono className="pointer-events-none absolute top-1/2 -right-24 -z-10 h-[300px] w-auto -translate-y-1/2 text-black/[0.035] sm:-right-10 sm:h-[400px]" />
      <div className="container-x flex min-h-[62svh] flex-col items-start justify-center py-16 sm:min-h-[560px] sm:items-center sm:text-center">
        <p className="mb-4 text-[15px] font-semibold text-brand animate-fade-up">8D Tam Havuzlu Oto Paspas</p>
        <h1 className="display-title max-w-[14ch]">
          Aracına özel. <span className="text-muted">Tam oturur.</span>
        </h1>
        <p className="mt-5 max-w-[38ch] text-[17px] leading-relaxed text-ink/70 sm:text-[21px]">
          Araca özel kalıp, kaymaz taban, su geçirmez EVA. Marka ve modelini seç, sana uygun paspası hemen bul.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 animate-fade-up [animation-delay:180ms]">
          <Link href="/#aracini-sec" className="btn-primary h-12 px-7 text-[16px]">Aracını Seç</Link>
          <Link href="/urunler" className="btn-ghost h-12 bg-white px-7 text-[16px]">Tüm Ürünler</Link>
        </div>
      </div>
    </section>
  );
}
