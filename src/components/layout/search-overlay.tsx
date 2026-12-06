"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "../ui/icons";
import { formatPrice } from "@/lib/format";

type Hit = { slug: string; name: string; price: number; image: { url: string; alt: string | null } | null };
const POPULAR = ["Corolla", "Egea", "Passat", "Caddy", "Duster", "Togg", "Tiguan", "Clio"];

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/arama?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        setResult(await res.json());
      } catch {
        /* iptal edildi */
      } finally {
        setLoading(false);
      }
    }, 160);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q]);

  // 2 harften kısa aramada sonuç listesi gösterilmez (türetilmiş değer).
  const hits = q.trim().length < 2 ? null : result ?? [];

  const submit = (term: string) => {
    if (!term.trim()) return;
    router.push(`/urunler?q=${encodeURIComponent(term.trim())}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Ürün ara">
      <button aria-label="Aramayı kapat" onClick={onClose} className="absolute inset-0 bg-black/25 backdrop-blur-sm animate-fade-in" />
      <div className="relative bg-white shadow-lift animate-fade-in sm:rounded-b-[var(--radius-xl2)]">
        <div className="container-x max-w-[760px] pt-3 pb-6 sm:pt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(q);
            }}
            className="flex items-center gap-2"
            role="search"
          >
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" size={20} />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                type="search"
                enterKeyHint="search"
                placeholder="Marka, model veya ürün ara"
                aria-label="Arama"
                className="h-12 w-full rounded-full bg-surface pr-4 pl-11 text-[16px] outline-none focus:ring-4 focus:ring-brand/15"
              />
            </div>
            <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/[0.04]" aria-label="Kapat">
              <CloseIcon />
            </button>
          </form>

          <div className="mt-4 max-h-[70vh] overflow-y-auto" aria-live="polite">
            {hits === null ? (
              <div>
                <p className="eyebrow mb-3">Popüler aramalar</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR.map((p) => (
                    <button key={p} onClick={() => setQ(p)} className="rounded-full bg-surface px-4 py-2 text-[14px] hover:bg-[#ebebef]">
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : loading && hits.length === 0 ? (
              <ul className="space-y-2" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <li key={i} className="flex items-center gap-3 p-2">
                    <div className="skeleton h-14 w-14" />
                    <div className="flex-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton mt-2 h-3 w-1/4" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : hits.length === 0 ? (
              <p className="py-6 text-center text-[15px] text-muted">“{q}” için sonuç bulunamadı.</p>
            ) : (
              <>
                <ul>
                  {hits.map((h) => (
                    <li key={h.slug}>
                      <Link href={`/urun/${h.slug}`} onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-surface">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                          {h.image ? <Image src={h.image.url} alt="" fill sizes="56px" className="object-cover" /> : null}
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-[14.5px] leading-snug">{h.name}</p>
                          <p className="mt-0.5 text-[13px] font-semibold">{formatPrice(h.price)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button onClick={() => submit(q)} className="link-arrow mt-3 px-2">
                  Tüm sonuçları gör →
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
