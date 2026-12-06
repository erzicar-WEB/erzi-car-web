"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bulkImport, type ImportRow } from "@/app/actions/admin";

const COLUMNS = ["ad", "fiyat", "indirimsiz_fiyat", "stok", "kategori", "marka", "model", "yil_baslangic", "yil_bitis", "kisa_aciklama", "aciklama", "aktif"];

/** Tırnaklı alanları destekleyen küçük CSV ayrıştırıcı (virgül veya noktalı virgül). */
function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export function BulkImport() {
  const router = useRouter();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();

  const template = () => {
    const csv = "﻿" + COLUMNS.join(";") + "\n" + "Renault Clio 5 (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas;6199;;;8d-havuzlu-paspas;Renault;Clio 5;2020;;;;evet\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "erzi-urun-sablonu.csv";
    a.click();
  };

  return (
    <div className="max-w-[900px] space-y-5">
      <div className="rounded-[var(--radius-card)] bg-surface p-5 text-[14px] leading-relaxed">
        <p><strong>Sütunlar:</strong> {COLUMNS.join(", ")}</p>
        <p className="mt-1 text-muted-2">Yalnızca <b>ad</b> zorunludur; fiyat “Fiyat &amp; Kampanya” kurallarından otomatik hesaplanır (fiyat sütunu dikkate alınmaz), desen addan (Diamond / Pirinç / Çizgili / Parlak) anlaşılır, anlaşılamazsa ürün pasif eklenir. <b>kategori</b> alanına kategori adı veya adresi (ör. 8d-havuzlu-paspas) yazılır. <b>marka/model</b> yoksa otomatik oluşturulur. <b>aktif</b> için “hayır” yazarsanız ürün pasif eklenir. Görselleri ekledikten sonra ürün düzenleme ekranından yükleyin.</p>
        <button onClick={template} className="link-arrow mt-3">Örnek şablonu indir</button>
      </div>
      <label className="btn-ghost cursor-pointer">
        CSV dosyası seç
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const parsed = parseCsv(await f.text());
            const head = (parsed.shift() ?? []).map((h) => h.trim().toLowerCase().replace(/^﻿/, ""));
            setRows(parsed.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])) as ImportRow));
            setResult(null);
            setErrors([]);
            e.target.value = "";
          }}
        />
      </label>
      {rows.length ? (
        <>
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead className="bg-surface text-left text-muted"><tr>{["ad", "fiyat", "stok", "kategori", "marka", "model", "yıl"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {rows.slice(0, 50).map((r, i) => (
                  <tr key={i} className={!r.ad ? "bg-sale/5" : ""}>
                    <td className="px-3 py-2">{r.ad}</td><td className="px-3 py-2">{r.fiyat}</td><td className="px-3 py-2">{r.stok}</td><td className="px-3 py-2">{r.kategori}</td><td className="px-3 py-2">{r.marka}</td><td className="px-3 py-2">{r.model}</td><td className="px-3 py-2">{[r.yil_baslangic, r.yil_bitis].filter(Boolean).join("–")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[14px] text-muted">{rows.length} satır okundu{rows.length > 50 ? " (ilk 50 gösteriliyor)" : ""}.</p>
          <button
            disabled={pending}
            onClick={() => start(async () => {
              const r = await bulkImport(rows);
              if (!r.ok) { setResult(r.error); return; }
              setResult(`${r.data!.created} ürün eklendi.`);
              setErrors(r.data!.errors);
              setRows([]);
              router.refresh();
            })}
            className="btn-primary"
          >
            {pending ? "Ekleniyor…" : `${rows.length} ürünü ekle`}
          </button>
        </>
      ) : null}
      {result ? <p className="rounded-xl bg-brand-soft px-4 py-3 text-[14.5px]" role="status">{result}</p> : null}
      {errors.length ? <ul className="list-disc space-y-1 pl-5 text-[13.5px] text-sale">{errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
    </div>
  );
}
