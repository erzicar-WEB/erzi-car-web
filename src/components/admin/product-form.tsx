"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProducts, saveProduct, type ProductPayload } from "@/app/actions/admin";
import { formatPrice } from "@/lib/format";
import { COLOR_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, type PricingSettings } from "@/lib/pricing";
import { ChevronLeft, ChevronRight, CloseIcon, PlusIcon } from "../ui/icons";
import { uploadImage } from "./image-upload";

type Opt = { id: string; name: string };
type BrandOpt = { name: string; models: string[] };

export function ProductForm({ initial, categories, brands, pricing }: { initial: ProductPayload; categories: Opt[]; brands: BrandOpt[]; pricing: PricingSettings }) {
  const router = useRouter();
  const [p, setP] = useState<ProductPayload>(initial);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof ProductPayload>(k: K, v: ProductPayload[K]) => setP((x) => ({ ...x, [k]: v }));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    setUploading((n) => n + list.length);
    for (const f of list) {
      try {
        const u = await uploadImage(f);
        setP((x) => ({ ...x, images: [...x.images, { url: u.url, width: u.width, height: u.height, alt: x.name }] }));
      } catch (e) {
        setMsg({ ok: false, text: `${f.name}: ${(e as Error).message}` });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const moveImg = (i: number, d: -1 | 1) =>
    setP((x) => {
      const imgs = [...x.images];
      const j = i + d;
      if (j < 0 || j >= imgs.length) return x;
      [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
      return { ...x, images: imgs };
    });

  const save = () =>
    start(async () => {
      setMsg(null);
      const r = await saveProduct(p);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setMsg({ ok: true, text: "Kaydedildi" });
      if (!p.id && r.data) router.replace(`/admin/urunler/${r.data.id}`);
      else router.refresh();
    });

  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const base = Number(p.custom_price) || pricing.standard;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="pb-28"
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title="Temel bilgiler">
            <Field label="Ürün adı">
              <input required className="input" value={p.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Kısa açıklama (liste ve arama sonuçlarında)">
              <input className="input" value={p.short_description ?? ""} onChange={(e) => set("short_description", e.target.value)} />
            </Field>
            <Field label="Açıklama">
              <textarea rows={6} className="input h-auto py-3" value={p.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </Card>

          <Card title="Görseller" desc="İlk paspas görseli kapak olarak kullanılır; “Araç” işaretli fotoğraflar yalnızca galeride görünür. Yüklenen görseller otomatik olarak WebP'ye çevrilir ve küçültülür.">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {p.images.map((img, i) => (
                <div key={img.url} className="group relative aspect-square overflow-hidden rounded-xl bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                  {i === 0 ? <span className="absolute top-1.5 left-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10.5px] text-white">Kapak</span> : null}
                  <button
                    type="button"
                    onClick={() => set("images", p.images.map((m, j) => (j === i ? { ...m, kind: m.kind === "arac" ? "paspas" : "arac" } : m)))}
                    className={`absolute top-1.5 right-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${img.kind === "arac" ? "bg-brand text-white" : "bg-white/90 text-ink"}`}
                    title="Araç fotoğrafları yalnızca ürün galerisinde gösterilir, kapak olarak kullanılmaz"
                  >
                    {img.kind === "arac" ? "Araç" : "Paspas"}
                  </button>
                  <select
                    aria-label="Varyant görseli"
                    title="Yalnızca seçilen varyantta gösterilir"
                    value={img.color ? `c:${img.color}` : img.mat_type ? `m:${img.mat_type}` : ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      set("images", p.images.map((m, j) => (j === i ? { ...m, color: v.startsWith("c:") ? (v.slice(2) as "siyah" | "bej") : null, mat_type: v.startsWith("m:") ? (v.slice(2) as "standart" | "halili") : null } : m)));
                    }}
                    className="absolute top-8 right-1.5 max-w-[86px] rounded-full bg-white/90 px-1.5 py-0.5 text-[10.5px]"
                  >
                    <option value="">Tüm varyantlar</option>
                    <option value="c:siyah">Siyah</option>
                    <option value="c:bej">Bej</option>
                    <option value="m:halili">Halılı</option>
                  </select>
                  <div className="absolute inset-x-1 bottom-1 flex justify-between">
                    <button type="button" onClick={() => moveImg(i, -1)} className="grid h-7 w-7 place-items-center rounded-full bg-white/90" aria-label="Sola taşı"><ChevronLeft size={14} /></button>
                    <button type="button" onClick={() => set("images", p.images.filter((_, j) => j !== i))} className="grid h-7 w-7 place-items-center rounded-full bg-white/90 text-sale" aria-label="Görseli kaldır"><CloseIcon size={14} /></button>
                    <button type="button" onClick={() => moveImg(i, 1)} className="grid h-7 w-7 place-items-center rounded-full bg-white/90" aria-label="Sağa taşı"><ChevronRight size={14} /></button>
                  </div>
                </div>
              ))}
              {Array.from({ length: uploading }, (_, i) => <div key={`u${i}`} className="skeleton aspect-square" />)}
              <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-center text-[13px] text-muted hover:border-brand hover:text-brand">
                <span><PlusIcon className="mx-auto" /> Görsel ekle</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
            <Field label="Video bağlantısı (YouTube veya .mp4, isteğe bağlı)">
              <input className="input" value={p.video_url ?? ""} onChange={(e) => set("video_url", e.target.value)} placeholder="https://youtube.com/shorts/..." />
            </Field>
          </Card>

          <Card title="Araç uyumluluğu" desc="Ürünün uyduğu marka / model / yıl aralığı. Yeni marka veya model yazarsanız otomatik oluşturulur. Bitiş yılı boşsa “günümüze kadar” kabul edilir.">
            <datalist id="brands">{brands.map((b) => <option key={b.name} value={b.name} />)}</datalist>
            <div className="space-y-2">
              {p.fitments.map((f, i) => {
                const models = brands.find((b) => b.name.toLowerCase() === f.brand.toLowerCase())?.models ?? [];
                const upd = (k: keyof typeof f, v: string) => set("fitments", p.fitments.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                return (
                  <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_90px_90px_40px]">
                    <input list="brands" placeholder="Marka" className="input h-11" value={f.brand} onChange={(e) => upd("brand", e.target.value)} />
                    <input list={`models-${i}`} placeholder="Model" className="input h-11" value={f.model} onChange={(e) => upd("model", e.target.value)} />
                    <datalist id={`models-${i}`}>{models.map((m) => <option key={m} value={m} />)}</datalist>
                    <input inputMode="numeric" placeholder="Yıl (ilk)" className="input h-11" value={f.year_from ?? ""} onChange={(e) => upd("year_from", e.target.value.replace(/\D/g, "").slice(0, 4))} />
                    <input inputMode="numeric" placeholder="Yıl (son)" className="input h-11" value={f.year_to ?? ""} onChange={(e) => upd("year_to", e.target.value.replace(/\D/g, "").slice(0, 4))} />
                    <button type="button" onClick={() => set("fitments", p.fitments.filter((_, j) => j !== i))} className="grid h-11 place-items-center rounded-xl text-sale hover:bg-surface" aria-label="Satırı sil"><CloseIcon size={18} /></button>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => set("fitments", [...p.fitments, { brand: "", model: "", year_from: "", year_to: "" }])} className="btn-ghost mt-2 h-10 px-4 text-[14px]">+ Araç ekle</button>
          </Card>

          <Card title="Renk / varyasyon seçenekleri" desc="Boş bırakılan fiyat ve stok alanlarında ürünün kendi fiyatı ve stoğu kullanılır.">
            <div className="space-y-2">
              {p.variants.map((v, i) => {
                const upd = (k: keyof typeof v, val: unknown) => set("variants", p.variants.map((x, j) => (j === i ? { ...x, [k]: val } : x)));
                return (
                  <div key={i} className="grid grid-cols-[44px_1fr_40px] gap-2 sm:grid-cols-[44px_1fr_110px_90px_70px_40px]">
                    <input type="color" aria-label="Renk" value={v.color_hex || "#111111"} onChange={(e) => upd("color_hex", e.target.value)} className="h-11 w-11 cursor-pointer rounded-xl border border-line p-1" />
                    <input placeholder="Ad (ör. Siyah)" className="input h-11" value={v.name} onChange={(e) => upd("name", e.target.value)} />
                    <input placeholder="Fiyat" inputMode="decimal" className="input order-last col-span-1 h-11 sm:order-none" value={v.price ?? ""} onChange={(e) => upd("price", e.target.value)} />
                    <input placeholder="Stok" inputMode="numeric" className="input order-last h-11 sm:order-none" value={v.stock ?? ""} onChange={(e) => upd("stock", e.target.value)} />
                    <label className="order-last flex items-center gap-1.5 text-[13px] sm:order-none"><input type="checkbox" checked={v.is_active ?? true} onChange={(e) => upd("is_active", e.target.checked)} /> Aktif</label>
                    <button type="button" onClick={() => set("variants", p.variants.filter((_, j) => j !== i))} className="grid h-11 place-items-center rounded-xl text-sale hover:bg-surface" aria-label="Seçeneği sil"><CloseIcon size={18} /></button>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => set("variants", [...p.variants, { name: "", color_hex: "#111111", price: "", stock: "", is_active: true }])} className="btn-ghost mt-2 h-10 px-4 text-[14px]">+ Seçenek ekle</button>
          </Card>

          <Card title="Özellikler" desc="Ürün sayfasında tablo olarak gösterilir.">
            <div className="space-y-2">
              {p.specs.map((s, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_40px] gap-2">
                  <input placeholder="Özellik (ör. Kalınlık)" className="input h-11" value={s.label} onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input placeholder="Değer (ör. 7 mm)" className="input h-11" value={s.value} onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                  <button type="button" onClick={() => set("specs", p.specs.filter((_, j) => j !== i))} className="grid h-11 place-items-center rounded-xl text-sale hover:bg-surface" aria-label="Özelliği sil"><CloseIcon size={18} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => set("specs", [...p.specs, { label: "", value: "" }])} className="btn-ghost mt-2 h-10 px-4 text-[14px]">+ Özellik ekle</button>
          </Card>

          <Card title="Arama motoru (SEO)">
            <Field label="Adres (slug)">
              <input className="input" value={p.slug ?? ""} onChange={(e) => set("slug", e.target.value)} placeholder="Boş bırakılırsa addan üretilir" />
            </Field>
            <Field label="SEO başlığı">
              <input className="input" value={p.seo_title ?? ""} onChange={(e) => set("seo_title", e.target.value)} maxLength={70} />
            </Field>
            <Field label="SEO açıklaması">
              <textarea rows={2} className="input h-auto py-3" value={p.seo_description ?? ""} onChange={(e) => set("seo_description", e.target.value)} maxLength={170} />
            </Field>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Durum">
            <Check label="Sitede yayında (aktif)" checked={p.is_active} onChange={(v) => set("is_active", v)} />
            <Check label="Öne çıkan ürün" checked={p.is_featured} onChange={(v) => set("is_featured", v)} />
            <Check label="“Çok satan” rafında göster" checked={p.is_bestseller} onChange={(v) => set("is_bestseller", v)} />
            <Field label="Sıra (küçük olan önce)">
              <input inputMode="numeric" className="input h-11" value={p.sort ?? 0} onChange={(e) => set("sort", e.target.value)} />
            </Field>
          </Card>
          {p.review_note ? (
            <section className="rounded-[var(--radius-card)] border border-sale/40 bg-sale/5 p-5">
              <h2 className="text-[15px] font-semibold text-sale">Kontrol gerekli</h2>
              <textarea rows={3} className="input mt-2 h-auto py-2 text-[13.5px]" value={p.review_note ?? ""} onChange={(e) => set("review_note", e.target.value)} />
              <p className="mt-1 text-[12.5px] text-muted">Uyum doğrulandıktan sonra notu silin; notlu ürün yayına alınamaz.</p>
            </section>
          ) : null}
          <Card title="Desen ve varyantlar" desc="Yalnızca gerçekten var olan seçenekleri işaretleyin.">
            <Field label="Desen">
              <select className="input" value={p.pattern ?? ""} onChange={(e) => set("pattern", (e.target.value || null) as ProductPayload["pattern"])}>
                <option value="">Belirlenmedi (fiyatsız, yayınlanamaz)</option>
                {(Object.keys(PATTERN_LABEL) as (keyof typeof PATTERN_LABEL)[]).map((k) => <option key={k} value={k}>{PATTERN_LABEL[k]}</option>)}
              </select>
            </Field>
            <div>
              <span className="label">Paspas tipi</span>
              <div className="flex flex-wrap gap-4">{(["standart", "halili"] as const).map((m) => <Check key={m} label={MAT_LABEL[m]} checked={p.mat_types.includes(m)} onChange={() => set("mat_types", toggle(p.mat_types, m))} />)}</div>
            </div>
            <div>
              <span className="label">Renk</span>
              <div className="flex flex-wrap gap-4">{(["siyah", "bej"] as const).map((c) => <Check key={c} label={COLOR_LABEL[c]} checked={p.colors.includes(c)} onChange={() => set("colors", toggle(p.colors, c))} />)}</div>
            </div>
            <div>
              <span className="label">Topukluk (standart EVA)</span>
              <div className="flex flex-wrap gap-4">{(["plastik", "metal"] as const).map((h) => <Check key={h} label={HEEL_LABEL[h]} checked={p.heels.includes(h)} onChange={() => set("heels", toggle(p.heels, h))} />)}</div>
              <p className="mt-1 text-[12.5px] text-muted">Halılı paspaslar her zaman metal topukludur.</p>
            </div>
          </Card>
          <Card title="Fiyat ve stok">
            <Field label="Özel fiyat (₺) — boşsa genel fiyat">
              <input inputMode="decimal" className="input" value={p.custom_price ?? ""} onChange={(e) => set("custom_price", e.target.value)} placeholder={`Genel: ${formatPrice(pricing.standard)}`} />
            </Field>
            <p className="text-[13px] text-muted">
              {p.pattern ? (
                <>Standart: {formatPrice(base)}{p.heels.includes("metal") ? ` · Metal: ${formatPrice(base + pricing.metal_add)}` : ""}{p.mat_types.includes("halili") ? ` · Halılı: ${formatPrice(pricing.carpet)}` : ""} (kampanya ve kapıda ödeme farkı hariç)</>
              ) : "Desen seçilmeden fiyat oluşmaz."}
            </p>
            <Field label="Stok adedi">
              <input inputMode="numeric" className="input" value={p.stock ?? ""} onChange={(e) => set("stock", e.target.value)} placeholder="Boş = stok takibi yok" />
            </Field>
            <Field label="Stok kodu (SKU)">
              <input className="input" value={p.sku ?? ""} onChange={(e) => set("sku", e.target.value)} />
            </Field>
          </Card>
          <Card title="Kategori">
            <select className="input" value={p.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
              <option value="">Kategorisiz</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Card>
          {p.id ? (
            <button
              type="button"
              className="w-full rounded-full py-3 text-[14px] text-sale hover:bg-sale/5"
              onClick={() =>
                confirm("Bu ürün kalıcı olarak silinecek ve geri alınamaz. Yalnızca gizlemek için “Sitede yayında” seçeneğini kapatabilirsiniz. Silinsin mi?") &&
                start(async () => {
                  const r = await deleteProducts([p.id!]);
                  if (r.ok) router.replace("/admin/urunler");
                  else setMsg({ ok: false, text: r.error });
                })
              }
            >
              Ürünü sil
            </button>
          ) : null}
        </div>
      </div>

      <div className="glass fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.06] lg:left-[248px]">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link href="/admin/urunler" className="text-[14px] text-muted hover:text-ink">← Ürünler</Link>
          <div className="flex items-center gap-3">
            {msg ? <span className={`text-[14px] ${msg.ok ? "text-ok" : "text-sale"}`} role="status">{msg.text}</span> : null}
            {p.id && initial.slug ? <Link href={`/urun/${initial.slug}`} target="_blank" className="btn-ghost h-11 px-5">Görüntüle</Link> : null}
            <button disabled={pending || uploading > 0} className="btn-primary h-11 px-7">{pending ? "Kaydediliyor…" : uploading ? "Görsel yükleniyor…" : "Kaydet"}</button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {desc ? <p className="mt-1 text-[13px] text-muted">{desc}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[14.5px]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-[var(--color-brand)]" />
      {label}
    </label>
  );
}
