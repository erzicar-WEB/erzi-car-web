"use client";
import Link from "next/link";
import { useState } from "react";
import { cart } from "@/lib/cart";
import { formatPrice, isInStock } from "@/lib/format";
import type { Product } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";
import { CheckIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "../ui/icons";
import { Price } from "./price";

export function BuyBox({ product, whatsapp, siteUrl }: { product: Product; whatsapp: string; siteUrl: string }) {
  const [variantId, setVariantId] = useState<string | null>(product.variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.price != null ? Number(variant.price) : product.price;
  const stock = variant ? (variant.stock ?? product.stock) : product.stock;
  const available = isInStock(stock);
  const maxQty = stock != null ? Math.max(1, Math.min(50, stock)) : 50;

  const add = () => {
    cart.add(
      {
        productId: product.id,
        variantId: variant?.id ?? null,
        slug: product.slug,
        name: product.name,
        variantName: variant?.name ?? null,
        price,
        image: product.images[0]?.url ?? null,
      },
      qty
    );
    setAdded(true);
    navigator.vibrate?.(10);
    setTimeout(() => setAdded(false), 2200);
  };

  const ask = whatsappUrl(whatsapp, `Merhaba, bu ürün hakkında bilgi almak istiyorum:\n${product.name}${variant ? ` (${variant.name})` : ""}\n${siteUrl}/urun/${product.slug}`);

  return (
    <div>
      <Price price={price} compareAt={product.compare_at_price} size="lg" />
      <p className={`mt-2 flex items-center gap-1.5 text-[14px] font-medium ${available ? "text-ok" : "text-sale"}`}>
        <span className={`h-2 w-2 rounded-full ${available ? "bg-ok" : "bg-sale"}`} />
        {!available ? "Tükendi" : stock != null && stock <= 5 ? `Stokta · son ${stock} adet` : "Stokta"}
      </p>

      {product.variants.length ? (
        <fieldset className="mt-7">
          <legend className="mb-3 text-[14px] font-semibold">
            Renk: <span className="font-normal text-muted-2">{variant?.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {product.variants.map((v) => {
              const out = !isInStock(v.stock ?? product.stock);
              return (
                <label key={v.id} className="cursor-pointer" title={v.name}>
                  <input type="radio" name="variant" className="peer sr-only" checked={v.id === variantId} onChange={() => setVariantId(v.id)} />
                  {v.color_hex ? (
                    <span className={`grid h-11 w-11 place-items-center rounded-full ring-2 ring-transparent ring-offset-2 transition peer-checked:ring-brand peer-focus-visible:ring-brand ${out ? "opacity-40" : ""}`}>
                      <span className="h-9 w-9 rounded-full border border-black/10" style={{ background: v.color_hex }} />
                      <span className="sr-only">{v.name}</span>
                    </span>
                  ) : (
                    <span className={`inline-flex h-11 items-center rounded-full border border-line px-5 text-[14px] transition peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand ${out ? "opacity-40" : ""}`}>{v.name}</span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="mt-7 flex items-center gap-3">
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
          {added ? (<><CheckIcon size={20} /> Sepete eklendi</>) : "Sepete Ekle"}
        </button>
      </div>
      <a href={ask} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-3 h-12 w-full text-[15px]">
        <WhatsAppIcon size={19} className="text-whatsapp" /> WhatsApp ile sor
      </a>

      {added ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-3 text-[14px] animate-fade-in" role="status">
          <span>Ürün sepetinize eklendi.</span>
          <Link href="/sepet" className="font-semibold text-brand">Sepete git</Link>
        </div>
      ) : null}

      {/* Mobil yapışkan satın alma çubuğu */}
      <div className="glass fixed inset-x-0 z-30 border-t border-black/[0.06] md:hidden" style={{ bottom: "calc(54px + env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-muted">{variant ? variant.name : product.name}</p>
            <p className="text-[17px] font-semibold">{formatPrice(price * qty)}</p>
          </div>
          <button onClick={add} disabled={!available} className="btn-primary h-11 px-6">
            {added ? <CheckIcon size={20} /> : "Sepete Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}
