"use client";
import { useState, useTransition } from "react";
import { saveSetting } from "@/app/actions/admin";

type FieldDef = { k: string; label: string; type?: "text" | "bool" | "textarea" };

export function SettingsForm({ settingKey, title, initial, fields }: { settingKey: "announcement" | "contact" | "social"; title: string; initial: Record<string, unknown>; fields: FieldDef[] }) {
  const [v, setV] = useState<Record<string, unknown>>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveSetting(settingKey, v);
          setMsg(r.ok ? "Kaydedildi" : r.error);
        });
      }}
      className="max-w-[640px] space-y-4 rounded-[var(--radius-card)] border border-line p-5"
    >
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {fields.map((f) =>
        f.type === "bool" ? (
          <label key={f.k} className="flex items-center gap-2 text-[14.5px]"><input type="checkbox" checked={Boolean(v[f.k])} onChange={(e) => setV({ ...v, [f.k]: e.target.checked })} /> {f.label}</label>
        ) : (
          <label key={f.k} className="block">
            <span className="label">{f.label}</span>
            {f.type === "textarea" ? (
              <textarea rows={3} className="input h-auto py-3" value={String(v[f.k] ?? "")} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
            ) : (
              <input className="input" value={String(v[f.k] ?? "")} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
            )}
          </label>
        )
      )}
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Kaydet</button>
        {msg ? <span className="text-[14px]" role="status">{msg}</span> : null}
      </div>
    </form>
  );
}
