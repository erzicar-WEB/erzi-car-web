"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { submitReview, type ActionResult } from "@/app/actions/shop";
import { browserClient } from "@/lib/supabase/browser";
import { StarIcon } from "../ui/icons";

/** Fotoğrafı tarayıcıda en fazla 1200 px WebP'ye küçültür ve özel depoda üyenin kendi klasörüne yükler.
 *  Herkese açık kopyayı yalnızca yönetici onaylarken oluşturur. */
async function uploadReviewPhoto(file: File, uid: string): Promise<{ path: string; preview: string }> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Yalnızca JPG, PNG veya WebP fotoğraf yükleyebilirsiniz.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Fotoğraf çok büyük (en fazla 15 MB).");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Fotoğraf dönüştürülemedi."))), "image/webp", 0.8));
  if (blob.size > 2 * 1024 * 1024) throw new Error("Fotoğraf 2 MB sınırını aşıyor.");
  const db = browserClient();
  const path = `${uid}/${crypto.randomUUID()}.webp`;
  const { error } = await db.storage.from("review-photos").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (error) throw new Error("Fotoğraf yüklenemedi.");
  return { path, preview: URL.createObjectURL(blob) };
}

export function ReviewForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [member, setMember] = useState<{ id: string; name: string } | null>(null);
  const [photo, setPhoto] = useState<{ path: string; preview: string } | null>(null);
  const [photoMsg, setPhotoMsg] = useState("");
  const [uploading, setUploading] = useState(false);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(submitReview, null);

  useEffect(() => {
    if (!open) return;
    const db = browserClient();
    db.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return;
      const { data: c } = await db.from("customers").select("first_name, last_name").eq("id", u.id).maybeSingle();
      setMember({ id: u.id, name: c ? `${c.first_name} ${(c.last_name ?? "").charAt(0)}.`.trim() : "" });
    });
  }, [open]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !member) return;
    setUploading(true);
    setPhotoMsg("");
    try {
      setPhoto(await uploadReviewPhoto(f, member.id));
    } catch (err) {
      setPhotoMsg((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  if (state?.ok) {
    return <p className="rounded-2xl bg-brand-soft px-5 py-4 text-[14.5px]" role="status">Teşekkürler! Değerlendirmeniz incelendikten sonra yayınlanacak.</p>;
  }
  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn-ghost">Değerlendirme yaz</button>;
  }
  return (
    <form action={action} className="max-w-[560px] space-y-4 rounded-[var(--radius-card)] bg-surface p-5">
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="photo_path" value={photo?.path ?? ""} />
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
        <span className="label">Görünecek adınız</span>
        <input name="name" required maxLength={60} className="input" autoComplete="given-name" key={member?.name ?? "guest"} defaultValue={member?.name ?? ""} />
      </label>
      <label className="block">
        <span className="label">Değerlendirmeniz</span>
        <textarea name="comment" required minLength={5} maxLength={1000} rows={4} className="input h-auto py-3" />
      </label>
      {member ? (
        <div>
          <span className="label">Fotoğraf (isteğe bağlı)</span>
          {photo ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.preview} alt="Yüklenen fotoğraf" className="h-20 w-20 rounded-xl object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="text-[14px] text-sale">Kaldır</button>
            </div>
          ) : (
            <label className="btn-ghost inline-flex h-11 cursor-pointer px-5 text-[14px]">
              {uploading ? "Yükleniyor…" : "Fotoğraf ekle"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} disabled={uploading} className="sr-only" />
            </label>
          )}
          {photoMsg ? <p className="mt-1 text-[13.5px] text-sale" role="alert">{photoMsg}</p> : null}
        </div>
      ) : (
        <p className="text-[13.5px] text-muted">
          <Link href={`/giris?next=${encodeURIComponent(typeof location !== "undefined" ? location.pathname : "/")}`} className="text-brand">Giriş yaparak</Link> fotoğraf ekleyebilir,
          bu ürünü satın aldıysanız “Doğrulanmış alıcı” etiketi alabilirsiniz.
        </p>
      )}
      {state && !state.ok ? <p className="text-[14px] text-sale" role="alert">{state.error}</p> : null}
      <button disabled={pending || uploading} className="btn-primary">{pending ? "Gönderiliyor…" : "Gönder"}</button>
    </form>
  );
}
