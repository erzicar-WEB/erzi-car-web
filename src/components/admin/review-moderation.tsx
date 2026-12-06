"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { moderateReview } from "@/app/actions/admin";
import { formatDate } from "@/lib/format";

type Row = { id: string; author_name: string; rating: number; comment: string; is_approved: boolean; created_at: string; verified_purchase: boolean; photo_url: string | null; preview: string | null; user_id: string | null; products: { name: string; slug: string } | null };

export function ReviewModeration({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const act = (id: string, a: "approve" | "hide" | "delete" | "photo") => start(async () => { await moderateReview(id, a); router.refresh(); });
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className={`rounded-[var(--radius-card)] border p-5 ${r.is_approved ? "border-line" : "border-brand/40 bg-brand-soft/40"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
            <span><strong className="text-ink">{r.author_name}</strong> · {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {formatDate(r.created_at)}</span>
            <span>{r.is_approved ? "Yayında" : "Onay bekliyor"}</span>
          </div>
          {r.products ? <p className="mt-1 text-[13px] text-muted">{r.products.name}</p> : null}
          <p className="mt-1 text-[12.5px] text-muted">
            {r.user_id ? "Üye" : "Misafir"}
            {r.verified_purchase ? <span className="ml-1 font-semibold text-ok">· Doğrulanmış alıcı</span> : null}
          </p>
          <p className="mt-2 text-[15px]">{r.comment}</p>
          {r.preview ? (
            <div className="mt-3 flex items-end gap-3">
              <a href={r.preview} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.preview} alt="Yorum fotoğrafı" loading="lazy" className="h-28 w-28 rounded-xl object-cover" />
              </a>
              <span className="text-[12.5px] text-muted">{r.photo_url ? "Fotoğraf yayında" : "Fotoğraf gizli — onaylanınca yayınlanır"}</span>
              <button disabled={pending} onClick={() => confirm("Fotoğraf silinsin mi?") && act(r.id, "photo")} className="text-[13.5px] text-sale">Fotoğrafı sil</button>
            </div>
          ) : null}
          <div className="mt-3 flex gap-4 text-[14px]">
            {r.is_approved ? (
              <button disabled={pending} onClick={() => act(r.id, "hide")} className="text-ink/70">Yayından kaldır</button>
            ) : (
              <button disabled={pending} onClick={() => act(r.id, "approve")} className="font-semibold text-ok">Onayla</button>
            )}
            <button disabled={pending} onClick={() => confirm("Yorum kalıcı olarak silinsin mi?") && act(r.id, "delete")} className="text-sale">Sil</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
