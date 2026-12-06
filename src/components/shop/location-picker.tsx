"use client";
import { useId, useMemo, useRef, useState } from "react";
import { DISTRICTS, PROVINCES, trKey } from "@/lib/tr-locations";
import { ChevronDown } from "../ui/icons";

/** Aranabilir açılır liste: yalnızca listedeki bir seçenek kabul edilir. */
export function SearchSelect({
  label,
  options,
  value,
  onChange,
  disabled,
  placeholder,
  name,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  name?: string;
}) {
  const id = useId();
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => {
    const q = trKey(query ?? "");
    if (!q) return options;
    const starts: string[] = [];
    const contains: string[] = [];
    for (const o of options) {
      const k = trKey(o);
      if (k.startsWith(q)) starts.push(o);
      else if (k.includes(q)) contains.push(o);
    }
    return [...starts, ...contains];
  }, [options, query]);

  const pick = (v: string) => {
    onChange(v);
    setQuery(null);
    setOpen(false);
  };

  const commit = () => {
    // Yazılan metin tam olarak bir seçeneğe karşılık geliyorsa onu seç; değilse önceki değere dön.
    if (query !== null) {
      const exact = options.find((o) => trKey(o) === trKey(query));
      if (exact) onChange(exact);
      else if (!query.trim()) onChange("");
    }
    setQuery(null);
    setOpen(false);
  };

  const scrollTo = (i: number) => list.current?.children[i]?.scrollIntoView({ block: "nearest" });

  return (
    <div className="relative">
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          className="input pr-10"
          value={query ?? value}
          onFocus={(e) => {
            setOpen(true);
            setActive(0);
            e.currentTarget.select();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => setTimeout(commit, 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              const n = Math.min(active + 1, matches.length - 1);
              setActive(n);
              scrollTo(n);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              const n = Math.max(active - 1, 0);
              setActive(n);
              scrollTo(n);
            } else if (e.key === "Enter" && open && matches[active]) {
              e.preventDefault();
              pick(matches[active]);
            } else if (e.key === "Escape") {
              setQuery(null);
              setOpen(false);
            }
          }}
        />
        <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
      </div>
      {open && !disabled ? (
        <ul
          id={`${id}-list`}
          ref={list}
          role="listbox"
          className="absolute inset-x-0 z-40 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white py-1 shadow-lift"
        >
          {matches.length ? (
            matches.map((o, i) => (
              <li
                key={o}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o === value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-4 py-2.5 text-[15px] ${i === active ? "bg-brand-soft text-brand" : ""} ${o === value ? "font-semibold" : ""}`}
              >
                {o}
              </li>
            ))
          ) : (
            <li className="px-4 py-2.5 text-[14px] text-muted">Sonuç bulunamadı</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

export type AddressValue = {
  city: string;
  district: string;
  neighborhood: string;
  street: string;
  building_no: string;
  apartment_no: string;
  address_note: string;
};
export const EMPTY_ADDRESS: AddressValue = { city: "", district: "", neighborhood: "", street: "", building_no: "", apartment_no: "", address_note: "" };

/** İl / ilçe (aranabilir, birbirine bağlı) + mahalle, sokak, bina, daire ve açık adres alanları. */
export function AddressFields({ value, onChange }: { value: AddressValue; onChange: (v: AddressValue) => void }) {
  const set = (k: keyof AddressValue) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <SearchSelect
          label="İl"
          options={PROVINCES}
          value={value.city}
          placeholder="İl ara"
          onChange={(city) => onChange({ ...value, city, district: city === value.city ? value.district : "" })}
        />
        <SearchSelect
          label="İlçe"
          options={value.city ? DISTRICTS[value.city] ?? [] : []}
          value={value.district}
          disabled={!value.city}
          placeholder={value.city ? "İlçe ara" : "Önce il seçin"}
          onChange={(district) => onChange({ ...value, district })}
        />
      </div>
      <label className="block"><span className="label">Mahalle</span><input required minLength={2} maxLength={100} className="input" value={value.neighborhood} onChange={set("neighborhood")} placeholder="Ör. Cumhuriyet" /></label>
      <label className="block"><span className="label">Cadde / sokak</span><input required minLength={2} maxLength={150} autoComplete="address-line1" className="input" value={value.street} onChange={set("street")} placeholder="Ör. Atatürk Cad." /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="label">Bina no</span><input maxLength={20} className="input" value={value.building_no} onChange={set("building_no")} /></label>
        <label className="block"><span className="label">Daire no</span><input maxLength={20} className="input" value={value.apartment_no} onChange={set("apartment_no")} /></label>
      </div>
      <label className="block"><span className="label">Açık adres / tarif (isteğe bağlı)</span><textarea rows={2} maxLength={300} className="input h-auto py-3" value={value.address_note} onChange={set("address_note")} placeholder="Ör. site adı, blok, kat" /></label>
    </div>
  );
}
