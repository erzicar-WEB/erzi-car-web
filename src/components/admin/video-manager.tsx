"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSetting } from "@/app/actions/admin";
import { browserClient } from "@/lib/supabase/browser";
import type { HomeVideo } from "@/lib/types";

const MAX_MB = 50;

export function VideoManager({ initial }: { initial: HomeVideo[] }) {
  const router = useRouter();
  const [list, setList] = useState<HomeVideo[]>(initial);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const upload = async (file: File) => {
    if (!file.type.startsWith("video/")) return setMsg("Yalnızca video dosyası yüklenebilir (MP4 önerilir).");
    if (file.size > MAX_MB * 1024 * 1024) return setMsg(`Video en fazla ${MAX_MB} MB olabilir.`);
    setBusy(true);
    setMsg("Yükleniyor…");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const path = `home/${crypto.randomUUID()}.${ext}`;
      const db = browserClient();
      const { error } = await db.storage.from("videos").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);
      const { data } = db.storage.from("videos").getPublicUrl(path);
      setList((l) => [...l, { url: data.publicUrl, title: "" }]);
      setMsg("Video eklendi. Yayına almak için Kaydet'e basın.");
    } catch (e) {
      setMsg(`Yüklenemedi: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const move = (i: number, d: number) =>
    setList((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  return (
    <section>
      <div className="mb-3">
        <h2 className="text-[16px] font-semibold">Videolar</h2>
        <p className="text-[13px] text-muted">Ana sayfada sağa kaydırmalı şeritte, sessiz ve otomatik oynar; ziyaretçi ses düğmesine basınca ses açılır. Dikey (9:16) MP4 önerilir, en fazla {MAX_MB} MB.</p>
      </div>
      {msg ? <p className="mb-3 text-[14px]" role="status">{msg}</p> : null}
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
        {list.length === 0 ? <li className="px-4 py-8 text-center text-[14px] text-muted">Henüz video yok — ana sayfada video bölümü gizli.</li> : null}
        {list.map((v, i) => (
          <li key={v.url + i} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <video src={v.url} muted playsInline preload="metadata" className="h-24 w-14 shrink-0 rounded-lg bg-ink object-cover" />
            <input
              className="input min-w-0 flex-1"
              placeholder="Başlık (isteğe bağlı)"
              value={v.title ?? ""}
              onChange={(e) => setList((l) => l.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))}
            />
            <div className="flex items-center gap-3 text-[14px]">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="text-brand disabled:opacity-30" aria-label="Yukarı taşı">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} className="text-brand disabled:opacity-30" aria-label="Aşağı taşı">↓</button>
              <button type="button" onClick={() => setList((l) => l.filter((_, k) => k !== i))} className="text-sale">Kaldır</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={`btn-ghost h-10 cursor-pointer px-4 text-[14px] ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "Yükleniyor…" : "+ Video yükle"}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) await upload(f);
            }}
          />
        </label>
        <div className="flex min-w-[260px] flex-1 gap-2">
          <input className="input" placeholder="veya video bağlantısı (https://…/video.mp4)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button
            type="button"
            className="btn-ghost h-10 shrink-0 px-4 text-[14px]"
            onClick={() => {
              if (!/^https:\/\/\S+$/.test(url.trim())) return setMsg("Geçerli bir https bağlantısı girin.");
              setList((l) => [...l, { url: url.trim(), title: "" }]);
              setUrl("");
            }}
          >
            Ekle
          </button>
        </div>
        <button
          type="button"
          disabled={pending || busy}
          className="btn-primary h-10 px-5"
          onClick={() =>
            start(async () => {
              const r = await saveSetting("videos", list.map((v) => ({ url: v.url, title: (v.title ?? "").trim() })));
              setMsg(r.ok ? "Kaydedildi — ana sayfada yayında." : r.error);
              if (r.ok) router.refresh();
            })
          }
        >
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
    </section>
  );
}
