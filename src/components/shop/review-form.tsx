"use client";
import { useActionState, useState } from "react";
import { submitReview, type ActionResult } from "@/app/actions/shop";
import { StarIcon } from "../ui/icons";

export function ReviewForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(submitReview, null);

  if (state?.ok) {
    return <p className="rounded-2xl bg-brand-soft px-5 py-4 text-[14.5px]" role="status">Teşekkürler! Yorumunuz onaylandıktan sonra yayınlanacak.</p>;
  }
  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn-ghost">Yorum yaz</button>;
  }
  return (
    <form action={action} className="max-w-[560px] space-y-4 rounded-[var(--radius-card)] bg-surface p-5">
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <span className="label">Puanınız</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Puan">
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} yıldız`} onClick={() => setRating(i)} className="p-1 text-[#f5a623]">
              <StarIcon size={28} filled={i <= rating} strokeWidth={1.4} />
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="label">Adınız</span>
        <input name="name" required maxLength={60} className="input" autoComplete="given-name" />
      </label>
      <label className="block">
        <span className="label">Yorumunuz</span>
        <textarea name="comment" required minLength={5} maxLength={1000} rows={4} className="input h-auto py-3" />
      </label>
      {state && !state.ok ? <p className="text-[14px] text-sale" role="alert">{state.error}</p> : null}
      <button disabled={pending} className="btn-primary">{pending ? "Gönderiliyor…" : "Gönder"}</button>
    </form>
  );
}
