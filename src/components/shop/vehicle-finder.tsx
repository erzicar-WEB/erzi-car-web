"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { VehicleBrand } from "@/lib/types";
import { ChevronDown, SearchIcon } from "../ui/icons";

function Select({ label, value, onChange, disabled, children }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="h-14 w-full appearance-none rounded-2xl border border-line bg-white pr-10 pl-4 text-[16px] text-ink outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:bg-surface disabled:text-muted"
      >
        {children}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted" />
    </label>
  );
}

export function VehicleFinder({ brands, initial, compact = false }: { brands: VehicleBrand[]; initial?: { marka?: string; model?: string; yil?: string }; compact?: boolean }) {
  const router = useRouter();
  const [brand, setBrand] = useState(initial?.marka ?? "");
  const [model, setModel] = useState(initial?.model ?? "");
  const [year, setYear] = useState(initial?.yil ?? "");
  const b = useMemo(() => brands.find((x) => x.slug === brand), [brands, brand]);
  const m = useMemo(() => b?.models.find((x) => x.slug === model), [b, model]);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (brand) p.set("marka", brand);
    if (model) p.set("model", model);
    if (year) p.set("yil", year);
    router.push(`/urunler${p.size ? `?${p}` : ""}`);
  };

  return (
    <form onSubmit={go} className={`grid gap-3 ${compact ? "" : "sm:grid-cols-[1fr_1fr_0.8fr_auto]"}`} aria-label="Aracına uygun ürünü bul">
      <Select label="Marka" value={brand} onChange={(v) => { setBrand(v); setModel(""); setYear(""); }}>
        <option value="">Marka seçin</option>
        {brands.map((x) => (
          <option key={x.id} value={x.slug}>{x.name}</option>
        ))}
      </Select>
      <Select label="Model" value={model} onChange={(v) => { setModel(v); setYear(""); }} disabled={!b}>
        <option value="">Model seçin</option>
        {b?.models.map((x) => (
          <option key={x.id} value={x.slug}>{x.name}</option>
        ))}
      </Select>
      <Select label="Yıl" value={year} onChange={setYear} disabled={!m || !m.years.length}>
        <option value="">Tüm yıllar</option>
        {m?.years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </Select>
      <button type="submit" disabled={!brand} className="btn-primary h-14 rounded-2xl px-7 text-[16px]">
        <SearchIcon size={19} /> Ürünleri Göster
      </button>
    </form>
  );
}
