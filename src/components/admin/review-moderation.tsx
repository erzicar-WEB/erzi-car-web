"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { moderateReview } from "@/app/actions/admin";
import { formatDate } from "@/lib/format";

type Row = { id: string; author_name: string; rating: number; comment: string; is_approved: boolean; created_at: string; products: { name: string; slug: string } | null };

export function ReviewModeration({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const act = (id: string, a: "approve" | "hide" | "delete") => start(async () => { await moderateReview(id, a); router.refresh(); });
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className={`rounded-[var(--radius-card)] border p-5 ${r.is_approved ? "border-line" : "border-brand/40 bg-brand-soft/40"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
            <span><strong className="text-ink">{r.author_name}</strong> · {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {formatDate(r.created_at)}</span>
            <span>{r.is_approved ? "Yayında" : "Onay bekliyor"}</span>
          </div>
          {r.products ? <p className="mt-1 text-[13px] text-muted">{r.products.name}</p> : null}
          <p className="mt-2 text-[15px]">{r.comment}</p>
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
