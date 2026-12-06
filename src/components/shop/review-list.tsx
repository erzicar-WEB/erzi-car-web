import Image from "next/image";
import type { Review, ReviewStats } from "@/lib/types";
import { Stars } from "./stars";

export function ReviewSummary({ stats }: { stats: ReviewStats }) {
  if (!stats.count) return <p className="mt-2 text-[15px] text-muted">Bu ürün için henüz değerlendirme yok.</p>;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-6">
      <div>
        <p className="text-[40px] leading-none font-semibold tracking-tight">{stats.average.toFixed(1)}</p>
        <Stars value={stats.average} size={15} />
        <p className="mt-1 text-[13.5px] text-muted">{stats.count} değerlendirme</p>
      </div>
      <ul className="w-full max-w-[280px] space-y-1" aria-label="Puan dağılımı">
        {[5, 4, 3, 2, 1].map((s) => {
          const n = stats.dist[String(s) as "1"] ?? 0;
          return (
            <li key={s} className="flex items-center gap-2 text-[13px] text-muted">
              <span className="w-3 text-right">{s}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
                <span className="block h-full rounded-full bg-[#f5a623]" style={{ width: `${stats.count ? (n / stats.count) * 100 : 0}%` }} />
              </span>
              <span className="w-6">{n}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ReviewCard({ r }: { r: Review }) {
  return (
    <figure className="rounded-[var(--radius-card)] bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Stars value={r.rating} size={15} />
        {r.verified_purchase ? <span className="rounded-full bg-[#e6f6ea] px-2 py-0.5 text-[11.5px] font-semibold text-ok">✓ Doğrulanmış alıcı</span> : null}
      </div>
      <blockquote className="mt-2 text-[15px] leading-relaxed">{r.comment}</blockquote>
      {r.photo_url ? (
        <a href={r.photo_url} target="_blank" rel="noopener" className="mt-3 block w-fit">
          <Image src={r.photo_url} alt={`${r.author_name} tarafından eklenen fotoğraf`} width={112} height={112} sizes="112px" className="h-28 w-28 rounded-xl object-cover" />
        </a>
      ) : null}
      <figcaption className="mt-3 text-[13px] font-semibold">{r.author_name}</figcaption>
    </figure>
  );
}
