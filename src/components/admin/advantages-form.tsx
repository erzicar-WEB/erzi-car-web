"use client";
import { useState, useTransition } from "react";
import { saveSetting } from "@/app/actions/admin";

type A = { icon: string; title: string; text: string };
const ICONS = [["fit", "Kalıp"], ["layers", "Katman"], ["truck", "Kargo"], ["chat", "Destek"], ["shield", "Güven"]];

export function AdvantagesForm({ initial }: { initial: A[] }) {
  const [list, setList] = useState<A[]>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const upd = (i: number, k: keyof A, v: string) => setList(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <section className="max-w-[640px] space-y-4 rounded-[var(--radius-card)] border border-line p-5">
      <h2 className="text-[16px] font-semibold">“Neden ERZİ?” avantajları</h2>
      <p className="text-[13px] text-muted">Yalnızca doğru ve doğrulanabilir bilgiler yazın (ör. garanti süresi gibi vaatleri sadece gerçekten sunuyorsanız ekleyin).</p>
      {list.map((a, i) => (
        <div key={i} className="space-y-2 rounded-xl bg-surface p-3">
          <div className="flex gap-2">
            <select className="input h-11 w-auto bg-white" value={a.icon} onChange={(e) => upd(i, "icon", e.target.value)} aria-label="Simge">
              {ICONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <input className="input h-11 bg-white" placeholder="Başlık" value={a.title} onChange={(e) => upd(i, "title", e.target.value)} />
            <button type="button" onClick={() => setList(list.filter((_, j) => j !== i))} className="px-2 text-[14px] text-sale">Sil</button>
          </div>
          <input className="input h-11 bg-white" placeholder="Açıklama" value={a.text} onChange={(e) => upd(i, "text", e.target.value)} />
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setList([...list, { icon: "shield", title: "", text: "" }])} className="btn-ghost">+ Ekle</button>
        <button disabled={pending} onClick={() => start(async () => { const r = await saveSetting("advantages", list.filter((a) => a.title.trim())); setMsg(r.ok ? "Kaydedildi" : r.error); })} className="btn-primary">Kaydet</button>
        {msg ? <span className="text-[14px]" role="status">{msg}</span> : null}
      </div>
    </section>
  );
}
