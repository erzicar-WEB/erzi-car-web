import Image from "next/image";
import Link from "next/link";
import type { Banner } from "@/lib/types";
import { EagleMark } from "../ui/logo";

export function Hero({ banner }: { banner?: Banner }) {
  if (banner?.image_url) {
    const dark = banner.theme === "dark";
    return (
      <section className="relative isolate overflow-hidden bg-surface">
        <Image src={banner.image_url} alt="" fill priority fetchPriority="high" sizes="100vw" className="-z-10 object-cover" />
        <div className={`absolute inset-0 -z-10 ${dark ? "bg-black/35" : "bg-white/10"}`} />
        <div className={`container-x flex min-h-[72svh] flex-col items-center justify-end pt-16 pb-14 text-center sm:min-h-[640px] sm:justify-center ${dark ? "text-white" : "text-ink"}`}>
          {banner.eyebrow ? <p className={`mb-3 text-[15px] font-semibold ${dark ? "text-white/80" : "text-brand"}`}>{banner.eyebrow}</p> : null}
          <h1 className="display-title max-w-[16ch]">{banner.title}</h1>
          {banner.subtitle ? <p className={`mt-4 max-w-[40ch] text-[17px] sm:text-[21px] ${dark ? "text-white/85" : "text-ink/70"}`}>{banner.subtitle}</p> : null}
          {banner.cta_url ? (
            <Link href={banner.cta_url} className="btn-primary mt-8 h-12 px-8 text-[16px]">
              {banner.cta_label || "Keşfet"}
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden bg-surface">
      <EagleMark className="pointer-events-none absolute top-1/2 -right-24 -z-10 h-[560px] w-[560px] -translate-y-1/2 text-black/[0.035] sm:-right-10 sm:h-[720px] sm:w-[720px]" />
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
