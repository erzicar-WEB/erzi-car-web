"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ProductImage } from "@/lib/types";
import { MatArt } from "./mat-art";
import { PlayIcon } from "../ui/icons";
import { useVariant } from "./variant-context";

function videoEmbed(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { kind: "iframe" as const, src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1` };
  return { kind: "video" as const, src: url };
}

export function Gallery({ images: all, name, videoUrl }: { images: ProductImage[]; name: string; videoUrl?: string | null }) {
  // Seçilen renk/paspas tipine ait görseller önce; başka varyanta ait görseller gizlenir; araç fotoğrafları sonda.
  const sel = useVariant()?.sel;
  const rank = (i: ProductImage) => (i.color || i.mat_type ? 0 : i.kind === "arac" ? 2 : 1);
  const images = all
    .filter((i) => !sel || ((!i.color || i.color === sel.color) && (!i.mat_type || i.mat_type === sel.mat)))
    .filter((i) => sel || (!i.color && !i.mat_type))
    .map((img, idx) => ({ img, idx }))
    .sort((a, b) => rank(a.img) - rank(b.img) || a.idx - b.idx)
    .map((x) => x.img);
  const selKey = sel ? `${sel.color}:${sel.mat}` : "";
  const slides: ({ type: "img"; img: ProductImage } | { type: "video"; url: string })[] = [
    ...images.map((img) => ({ type: "img" as const, img })),
    ...(videoUrl ? [{ type: "video" as const, url: videoUrl }] : []),
  ];
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    track.current?.scrollTo({ left: 0 });
  }, [selKey]);

  if (!slides.length) {
    return (
      <div className="aspect-square overflow-hidden rounded-[var(--radius-xl2)]">
        <MatArt label={name.match(/^(.*?\))/)?.[1]} />
      </div>
    );
  }

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div>
      <div className="relative">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setActive(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[var(--radius-xl2)] bg-surface"
          aria-roledescription="galeri"
        >
          {slides.map((s, i) => (
            <div key={i} className="relative h-full w-full shrink-0 snap-center" aria-label={`${i + 1} / ${slides.length}`}>
              {s.type === "img" ? (
                <Image
                  src={s.img.url}
                  alt={s.img.alt || name}
                  fill
                  priority={i === 0}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  sizes="(min-width:1024px) 600px, 100vw"
                  className="object-cover"
                />
              ) : (
                (() => {
                  const v = videoEmbed(s.url);
                  return v.kind === "iframe" ? (
                    <iframe src={v.src} title={`${name} video`} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" />
                  ) : (
                    <video src={v.src} controls playsInline preload="none" className="h-full w-full object-cover" />
                  );
                })()
              )}
            </div>
          ))}
        </div>
        {slides.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden">
            {slides.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-ink/80" : "w-1.5 bg-ink/25"}`} />
            ))}
          </div>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div className="no-scrollbar mt-3 hidden gap-2 overflow-x-auto lg:flex">
          {slides.map((s, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Görsel ${i + 1}`}
              aria-current={i === active}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface ring-2 transition ${i === active ? "ring-ink" : "ring-transparent hover:ring-line"}`}
            >
              {s.type === "img" ? (
                <Image src={s.img.url} alt="" fill sizes="80px" className="object-cover" />
              ) : (
                <span className="grid h-full place-items-center text-ink"><PlayIcon /></span>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
