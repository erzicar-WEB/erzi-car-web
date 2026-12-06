"use client";
import { browserClient } from "@/lib/supabase/browser";

export type Uploaded = { url: string; width: number; height: number };

/** Görseli tarayıcıda en fazla 1600 px'e küçültüp WebP'ye çevirir, Supabase Storage'a yükler. */
export async function uploadImage(file: File, folder = "products"): Promise<Uploaded> {
  if (!file.type.startsWith("image/")) throw new Error("Yalnızca görsel dosyaları yüklenebilir");
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Görsel dönüştürülemedi"))), "image/webp", 0.85));
  const path = `${folder}/${crypto.randomUUID()}.webp`;
  const db = browserClient();
  const { error } = await db.storage.from("media").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  const { data } = db.storage.from("media").getPublicUrl(path);
  return { url: data.publicUrl, width: w, height: h };
}

export function SingleImageField({ value, onChange, label = "Görsel", folder = "banners" }: { value: string | null; onChange: (url: string | null) => void; label?: string; folder?: string }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className="relative h-20 w-32 overflow-hidden rounded-xl bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-[12px] text-muted">Yok</span>}
        </div>
        <label className="btn-ghost h-10 cursor-pointer px-4 text-[14px]">
          Yükle
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                onChange((await uploadImage(f, folder)).url);
              } catch (err) {
                alert((err as Error).message);
              }
              e.target.value = "";
            }}
          />
        </label>
        {value ? <button type="button" onClick={() => onChange(null)} className="text-[14px] text-sale">Kaldır</button> : null}
      </div>
    </div>
  );
}
