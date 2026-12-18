"use client";
import { useEffect, useRef, useState } from "react";
import type { HomeVideo } from "@/lib/types";

/** Ana sayfa video şeridi: sessiz otomatik oynatma, görünmeyen video durur, ses düğmesi tek videoyu açar. */
export function VideoStrip({ videos }: { videos: HomeVideo[] }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [sound, setSound] = useState<number | null>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }
      },
      { threshold: 0.5 },
    );
    refs.current.forEach((v) => v && io.observe(v));
    return () => io.disconnect();
  }, [videos.length]);

  useEffect(() => {
    refs.current.forEach((v, i) => {
      if (!v) return;
      v.muted = sound !== i;
      if (sound === i) v.play().catch(() => {});
    });
  }, [sound]);

  if (!videos.length) return null;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="videolar">
      <div className="container-x">
        <h2 id="videolar" className="section-title mb-6 sm:mb-8">Videolar</h2>
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 sm:-mx-6 sm:gap-4 sm:px-6">
          {videos.map((v, i) => {
            const on = sound === i;
            return (
              <figure key={v.url + i} className="relative w-[62vw] max-w-[280px] shrink-0 snap-start sm:w-[260px]">
                <div className="relative aspect-[9/16] overflow-hidden rounded-[var(--radius-card)] bg-ink">
                  <video
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    src={v.url}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onClick={() => setSound(on ? null : i)}
                    className="h-full w-full cursor-pointer object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setSound(on ? null : i)}
                    aria-label={on ? "Sesi kapat" : "Sesi aç"}
                    aria-pressed={on}
                    className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/70"
                  >
                    {on ? <SpeakerOn /> : <SpeakerOff />}
                  </button>
                </div>
                {v.title ? <figcaption className="mt-2 px-1 text-[14px] font-medium">{v.title}</figcaption> : null}
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SpeakerOn() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}
function SpeakerOff() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </svg>
  );
}
