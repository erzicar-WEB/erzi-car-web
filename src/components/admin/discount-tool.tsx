"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { applyDiscount, removeDiscount } from "@/app/actions/admin";

export function DiscountTool({ categories, ids }: { categories: { id: string; name: string }[]; ids: string[] }) {
  const router = useRouter();
  const [scope, setScope] = useState<"all" | "category" | "ids">(ids.length ? "ids" : "category");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [percent, setPercent] = useState("10");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const target = scope === "all" ? "tüm ürünlere" : scope === "ids" ? `seçilen ${ids.length} ürüne` : `“${categories.find((c) => c.id === categoryId)?.name.replace("— ", "")}” kategorisine`;

  return (
    <div className="max-w-[560px] space-y-5 rounded-[var(--radius-card)] border border-line p-6">
      <fieldset className="space-y-2">
        <legend className="label">Kapsam</legend>
        {ids.length ? <label className="flex items-center gap-2 text-[14.5px]"><input type="radio" checked={scope === "ids"} onChange={() => setScope("ids")} /> Ürün listesinde seçilen {ids.length} ürün</label> : null}
        <label className="flex items-center gap-2 text-[14.5px]"><input type="radio" checked={scope === "category"} onChange={() => setScope("category")} /> Bir kategori</label>
        {scope === "category" ? (
          <select className="input ml-6 w-[calc(100%-1.5rem)]" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        ) : null}
        <label className="flex items-center gap-2 text-[14.5px]"><input type="radio" checked={scope === "all"} onChange={() => setScope("all")} /> Tüm ürünler</label>
      </fieldset>
      <label className="block">
        <span className="label">İndirim oranı (%)</span>
        <input inputMode="numeric" className="input" value={percent} onChange={(e) => setPercent(e.target.value.replace(/\D/g, "").slice(0, 2))} />
      </label>
      <p className="rounded-xl bg-surface p-3 text-[13.5px] text-muted-2">
        Örnek: ₺6.199 olan ürün %{percent || 0} indirimle ₺{Math.round(6199 * (1 - (Number(percent) || 0) / 100)).toLocaleString("tr-TR")} olur; eski fiyat üstü çizili gösterilir. Zaten indirimde olan ürünlerde oran, indirimsiz fiyat üzerinden yeniden hesaplanır.
      </p>
      {msg ? <p className="text-[14px]" role="status">{msg}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button
          disabled={pending || !Number(percent)}
          onClick={() => confirm(`%${percent} indirim ${target} uygulanacak. Onaylıyor musunuz?`) && start(async () => {
            const r = await applyDiscount({ scope, categoryId, ids, percent: Number(percent) });
            setMsg(r.ok ? `${r.data?.count} ürüne indirim uygulandı.` : r.error);
            router.refresh();
          })}
          className="btn-primary"
        >
          İndirimi uygula
        </button>
        <button
          disabled={pending}
          onClick={() => confirm(`${target[0].toUpperCase() + target.slice(1)} uygulanan indirim kaldırılıp eski fiyata dönülecek. Onaylıyor musunuz?`) && start(async () => {
            const r = await removeDiscount({ scope, categoryId, ids });
            setMsg(r.ok ? `${r.data?.count} üründe indirim kaldırıldı.` : r.error);
            router.refresh();
          })}
          className="btn-ghost"
        >
          İndirimi kaldır
        </button>
      </div>
    </div>
  );
}
