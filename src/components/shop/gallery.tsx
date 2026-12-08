"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const [zoom, setZoom] = useState<number | null>(null);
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
          aria-hidden
          className="pointer-events-none absolute inset-x-[8%] -bottom-5 h-20 rounded-full bg-[#0071e3]/40 blur-3xl"
        />
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setActive(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar relative flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[var(--radius-xl2)] bg-surface shadow-[0_18px_40px_-18px_rgba(0,113,227,0.55)]"
          aria-roledescription="galeri"
        >
          {slides.map((s, i) => (
            <div key={i} className="relative h-full w-full shrink-0 snap-center" aria-label={`${i + 1} / ${slides.length}`}>
              {s.type === "img" ? (
                <button
                  type="button"
                  onClick={() => setZoom(images.indexOf(s.img))}
                  aria-label="Görseli büyüt"
                  className="relative block h-full w-full cursor-zoom-in"
                >
                  <Image
                    src={s.img.url}
                    alt={s.img.alt || name}
                    fill
                    priority={i === 0}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    sizes="(min-width:1024px) 600px, 100vw"
                    quality={90}
                    className="object-cover"
                  />
                </button>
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
      {zoom !== null && images[zoom] ? (
        <Lightbox images={images} name={name} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} />
      ) : null}
    </div>
  );
}

function Lightbox({
  images,
  name,
  index,
  onIndex,
  onClose,
}: {
  images: ProductImage[];
  name: string;
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const n = images.length;
  const step = useCallback((d: number) => onIndex((index + d + n) % n), [index, n, onIndex]);
  const touchX = useRef<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const img = images[index];
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} görseli`}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="relative h-[min(92vh,92vw)] w-[min(92vh,92vw)]" onClick={(e) => e.stopPropagation()}>
        <div aria-hidden className="pointer-events-none absolute inset-x-[10%] -bottom-6 h-24 rounded-full bg-[#0071e3]/45 blur-3xl" />
        <Image key={img.url} src={img.url} alt={img.alt || name} fill sizes="92vw" quality={90} className="rounded-2xl object-contain" />
      </div>
      <button
        ref={closeBtn}
        type="button"
        onClick={onClose}
        aria-label="Kapat"
        className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-2xl leading-none text-white transition hover:bg-white/20"
      >
        ×
      </button>
      {n > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Önceki görsel"
            className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20 sm:grid"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Sonraki görsel"
            className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20 sm:grid"
          >
            ›
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-sm text-white">
            {index + 1} / {n}
          </p>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
