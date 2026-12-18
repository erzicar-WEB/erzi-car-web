"use client";
import Link from "next/link";
import { useState } from "react";
import { cart } from "@/lib/cart";
import { formatPrice, isInStock } from "@/lib/format";
import { COLOR_HEX, COLOR_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, unitPrice, type Color, type Heel, type MatType, pickupDiscount } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { orderMessage, whatsappUrl } from "@/lib/whatsapp";
import { CheckIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "../ui/icons";
import { FavButton } from "./fav-button";
import { PriceTag, usePricing } from "./pricing-context";
import { useVariant, type Selection } from "./variant-context";

export function vehicleOf(p: Pick<Product, "name">) {
  return p.name.match(/^(.*?) – /)?.[1] ?? p.name;
}

function Chip({ checked, onChange, children, name }: { checked: boolean; onChange: () => void; children: React.ReactNode; name: string }) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={name} className="peer sr-only" checked={checked} onChange={onChange} />
      <span className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[14px] transition peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
        {children}
      </span>
    </label>
  );
}

export function BuyBox({ product, whatsapp, siteUrl }: { product: Product; whatsapp: string; siteUrl: string }) {
  const { pricing, campaign, now } = usePricing();
  const ctx = useVariant();
  const [localSel, setLocalSel] = useState<Selection>({ color: product.colors[0] ?? "siyah", heel: product.heels[0] ?? "plastik", mat: product.mat_types[0] ?? "standart" });
  const sel = ctx?.sel ?? localSel;
  const setSel = ctx?.setSel ?? setLocalSel;
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const priced = !!product.pattern && product.price > 0;
  const available = priced && isInStock(product.stock);
  const maxQty = product.stock != null ? Math.max(1, Math.min(50, product.stock)) : 50;
  const heel: Heel = sel.mat === "halili" ? "metal" : sel.heel;
  const u = unitPrice({ custom_price: product.custom_price }, { ...sel, heel }, pricing, campaign, now);

  const add = () => {
    cart.add({ productId: product.id, slug: product.slug, name: product.name, image: product.images.find((i) => i.kind !== "arac")?.url ?? null, pattern: product.pattern, color: sel.color, heel, mat: sel.mat }, qty);
    setAdded(true);
    navigator.vibrate?.(10);
    setTimeout(() => setAdded(false), 2200);
  };

  const url = `${siteUrl}/urun/${product.slug}`;
  const waOrder = whatsappUrl(
    whatsapp,
    orderMessage({
      lines: [{ vehicle: vehicleOf(product), name: product.name, pattern: product.pattern, color: sel.color, heel, mat: sel.mat, quantity: qty, url }],
      delivery: null,
      productTotal: u.price * qty,
      pickupDiscount: 0,
      total: u.price * qty,
    })
  );
  const ask = whatsappUrl(whatsapp, `Merhaba, bu ürün hakkında bilgi almak istiyorum:\n${product.name}\n${url}`);

  const label = [product.pattern ? PATTERN_LABEL[product.pattern] : null, COLOR_LABEL[sel.color], sel.mat === "halili" ? MAT_LABEL.halili : HEEL_LABEL[heel]].filter(Boolean).join(" · ");

  if (!priced) {
    return (
      <div>
        <p className="text-[16px] font-medium text-muted-2">Bu ürünün fiyatı ve uyumu doğrulanıyor. Bilgi için WhatsApp’tan yazın.</p>
        <a href={ask} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-4 h-12 w-full text-[15px]">
          <WhatsAppIcon size={19} /> WhatsApp ile sor
        </a>
      </div>
    );
  }

  return (
    <div>
      <PriceTag normal={u.normal} discount={u.discount} size="lg" />
      <p className="mt-1 text-[14px] text-muted">Kargo ücretsiz · Depodan teslimde {formatPrice(pickupDiscount(pricing))} indirim</p>
      <p className={`mt-2 flex items-center gap-1.5 text-[14px] font-medium ${available ? "text-ok" : "text-sale"}`}>
        <span className={`h-2 w-2 rounded-full ${available ? "bg-ok" : "bg-sale"}`} />
        {!available ? "Tükendi" : product.stock != null && product.stock <= 5 ? `Stokta · son ${product.stock} adet` : "Stokta"}
      </p>

      {product.pattern && product.siblings.length ? (
        <fieldset className="mt-7">
          <legend className="mb-3 text-[14px] font-semibold">Desen: <span className="font-normal text-muted-2">{PATTERN_LABEL[product.pattern]}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            <span className="inline-flex h-11 items-center rounded-full border border-brand bg-brand-soft px-5 text-[14px] text-brand" aria-current="true">{PATTERN_LABEL[product.pattern]}</span>
            {product.siblings.map((s) => (
              <Link key={s.slug} href={`/urun/${s.slug}`} className="inline-flex h-11 items-center rounded-full border border-line px-5 text-[14px] hover:border-ink/40">{PATTERN_LABEL[s.pattern]}</Link>
            ))}
          </div>
        </fieldset>
      ) : null}

      {product.mat_types.length > 1 ? (
        <fieldset className="mt-6">
          <legend className="mb-3 text-[14px] font-semibold">Paspas tipi: <span className="font-normal text-muted-2">{MAT_LABEL[sel.mat]}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            {product.mat_types.map((m: MatType) => (
              <Chip key={m} name="mat" checked={sel.mat === m} onChange={() => setSel({ ...sel, mat: m })}>{MAT_LABEL[m]}</Chip>
            ))}
          </div>
          {sel.mat === "halili" ? <p className="mt-2 text-[13px] text-muted">Halılı paspaslar metal topukluk ile gelir.</p> : null}
        </fieldset>
      ) : null}

      {product.colors.length > 1 ? (
        <fieldset className="mt-6">
          <legend className="mb-3 text-[14px] font-semibold">Renk: <span className="font-normal text-muted-2">{COLOR_LABEL[sel.color]}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            {product.colors.map((c: Color) => (
              <Chip key={c} name="color" checked={sel.color === c} onChange={() => setSel({ ...sel, color: c })}>
                <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: COLOR_HEX[c] }} /> {COLOR_LABEL[c]}
              </Chip>
            ))}
          </div>
        </fieldset>
      ) : null}

      {sel.mat !== "halili" && product.heels.length > 1 ? (
        <fieldset className="mt-6">
          <legend className="mb-3 text-[14px] font-semibold">Topukluk: <span className="font-normal text-muted-2">{HEEL_LABEL[sel.heel]}</span></legend>
          <div className="flex flex-wrap gap-2.5">
            {product.heels.map((h: Heel) => (
              <Chip key={h} name="heel" checked={sel.heel === h} onChange={() => setSel({ ...sel, heel: h })}>
                {HEEL_LABEL[h]}{h === "metal" ? <span className="text-muted">+{formatPrice(pricing.metal_add)}</span> : null}
              </Chip>
            ))}
          </div>
        </fieldset>
      ) : null}

      <p className="mt-5 text-[13.5px] text-muted-2">Seçiminiz: {label}</p>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex h-12 items-center rounded-full bg-surface" role="group" aria-label="Adet">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-30" disabled={qty <= 1} aria-label="Azalt">
            <MinusIcon size={18} />
          </button>
          <span className="w-6 text-center text-[16px] font-semibold tabular-nums" aria-live="polite">{qty}</span>
          <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-30" disabled={qty >= maxQty} aria-label="Artır">
            <PlusIcon size={18} />
          </button>
        </div>
        <button onClick={add} disabled={!available} className="btn-primary h-12 flex-1 text-[16px]">
          {added ? (<><CheckIcon size={20} /> Sepete eklendi</>) : "Sepete ekle"}
        </button>
        <FavButton productId={product.id} name={product.name} variant="detail" />
      </div>
      <a href={waOrder} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-3 h-12 w-full text-[15px]">
        <WhatsAppIcon size={19} /> WhatsApp’tan sipariş ver
      </a>

      {added ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-3 text-[14px] animate-fade-in" role="status">
          <span>Ürün sepetinize eklendi.</span>
          <Link href="/sepet" className="font-semibold text-brand">Sepete git</Link>
        </div>
      ) : null}

      {/* Mobil yapışkan satın alma çubuğu */}
      <div className="glass fixed inset-x-0 z-30 border-t border-black/[0.06] md:hidden" style={{ bottom: "calc(54px + env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-2 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-muted">{label}</p>
            <p className="text-[17px] font-semibold" suppressHydrationWarning>{formatPrice(u.price * qty)}</p>
          </div>
          <a href={waOrder} target="_blank" rel="noopener noreferrer" className="btn-whatsapp grid h-11 w-11 place-items-center !p-0" aria-label="WhatsApp’tan sipariş ver">
            <WhatsAppIcon size={20} />
          </a>
          <button onClick={add} disabled={!available} className="btn-primary h-11 px-5">
            {added ? <CheckIcon size={20} /> : "Sepete ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}
