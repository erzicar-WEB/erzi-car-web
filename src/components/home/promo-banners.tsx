import Image from "next/image";
import Link from "next/link";
import type { Banner } from "@/lib/types";

export function PromoBanners({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section className="py-6">
      <div className="container-x grid gap-3 sm:grid-cols-2 sm:gap-4">
        {banners.map((b) => {
          const dark = b.theme === "dark";
          const body = (
            <div className={`relative isolate flex min-h-[340px] flex-col items-center overflow-hidden rounded-[var(--radius-xl2)] px-6 pt-10 text-center ${dark ? "bg-ink text-white" : "bg-surface text-ink"}`}>
              {b.image_url ? <Image src={b.image_url} alt="" fill sizes="(min-width:640px) 50vw, 100vw" className="-z-10 object-cover" /> : null}
              {b.eyebrow ? <p className={`text-[14px] font-semibold ${dark ? "text-white/70" : "text-brand"}`}>{b.eyebrow}</p> : null}
              <h3 className="mt-1 text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{b.title}</h3>
              {b.subtitle ? <p className={`mt-2 max-w-[34ch] text-[15px] ${dark ? "text-white/80" : "text-ink/70"}`}>{b.subtitle}</p> : null}
              {b.cta_label ? <span className="link-arrow mt-4">{b.cta_label} ›</span> : null}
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
