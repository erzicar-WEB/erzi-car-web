"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { createOrder } from "@/app/actions/shop";
import { cart, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";
import { BagIcon, CheckIcon, MinusIcon, PlusIcon, TrashIcon, WhatsAppIcon } from "../ui/icons";
import { MatArt } from "./mat-art";

type Form = { name: string; phone: string; city: string; district: string; address: string; note: string };
const EMPTY: Form = { name: "", phone: "", city: "", district: "", address: "", note: "" };

export function CartView({ whatsapp }: { whatsapp: string }) {
  const { items, total, count } = useCart();
  const [form, setForm] = useState<Form>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ orderNo: string; url: string } | null>(null);
  const [pending, start] = useTransition();

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await createOrder({
        ...form,
        items: items.map((i) => ({ product_id: i.productId, variant_id: i.variantId, quantity: i.quantity })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const { orderNo, total: serverTotal } = res.data!;
      const lines = items.map((i) => `• ${i.quantity} × ${i.name}${i.variantName ? ` (${i.variantName})` : ""} — ${formatPrice(i.price * i.quantity)}`);
      const text = [
        `Merhaba, sipariş vermek istiyorum.`,
        `Sipariş No: ${orderNo}`,
        ``,
        ...lines,
        ``,
        `Toplam: ${formatPrice(serverTotal)}`,
        ``,
        `Ad Soyad: ${form.name}`,
        `Telefon: ${form.phone}`,
        `Adres: ${form.address}, ${form.district ? form.district + " / " : ""}${form.city}`,
        form.note ? `Not: ${form.note}` : "",
        ``,
        `Ödemeyi IBAN ile havale/EFT olarak yapacağım; IBAN bilgisini iletebilir misiniz?`,
      ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
      const url = whatsappUrl(whatsapp, text);
      cart.clear();
      setDone({ orderNo, url });
      const w = window.open(url, "_blank");
      if (!w) window.location.href = url;
    });
  };

  if (done) {
    return (
      <div className="mx-auto max-w-[520px] py-16 text-center animate-fade-up">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok text-white"><CheckIcon size={32} /></div>
        <h1 className="mt-6 text-[30px] font-semibold tracking-tight">Siparişiniz alındı</h1>
        <p className="mt-2 text-[16px] text-muted-2">Sipariş numaranız <strong className="text-ink">{done.orderNo}</strong>. Siparişin onayı ve IBAN bilgisi için WhatsApp mesajını göndermeyi unutmayın.</p>
        <a href={done.url} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-8 h-12 px-8 text-[16px]">
          <WhatsAppIcon size={20} /> WhatsApp mesajını aç
        </a>
        <div className="mt-4">
          <Link href="/urunler" className="link-arrow">Alışverişe devam et</Link>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="mx-auto max-w-[480px] py-20 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-surface text-muted"><BagIcon size={34} /></div>
        <h1 className="mt-6 text-[28px] font-semibold tracking-tight">Sepetiniz boş</h1>
        <p className="mt-2 text-[16px] text-muted">Aracınıza uygun paspası bulmak için ürünlere göz atın.</p>
        <Link href="/urunler" className="btn-primary mt-8 h-12 px-8 text-[16px]">Ürünlere göz at</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 py-8 lg:grid-cols-[1fr_400px] lg:gap-14 lg:py-12">
      <section aria-labelledby="sepet-baslik">
        <h1 id="sepet-baslik" className="text-[32px] font-semibold tracking-tight sm:text-[40px]">Sepetiniz</h1>
        <p className="mt-1 text-[15px] text-muted">{count} ürün</p>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {items.map((i) => (
            <li key={`${i.productId}:${i.variantId}`} className="flex gap-4 py-5">
              <Link href={`/urun/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-28 sm:w-28">
                {i.image ? <Image src={i.image} alt="" fill sizes="112px" className="object-cover" /> : <MatArt />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/urun/${i.slug}`} className="line-clamp-2 text-[15px] leading-snug font-medium hover:text-brand">{i.name}</Link>
                {i.variantName ? <p className="mt-0.5 text-[13px] text-muted">Renk: {i.variantName}</p> : null}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex h-10 items-center rounded-full bg-surface">
                    <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity - 1)} className="grid h-10 w-10 place-items-center" aria-label="Azalt"><MinusIcon size={16} /></button>
                    <span className="w-6 text-center text-[15px] font-semibold tabular-nums">{i.quantity}</span>
                    <button onClick={() => cart.setQty(i.productId, i.variantId, i.quantity + 1)} className="grid h-10 w-10 place-items-center" aria-label="Artır"><PlusIcon size={16} /></button>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[16px] font-semibold">{formatPrice(i.price * i.quantity)}</span>
                    <button onClick={() => cart.remove(i.productId, i.variantId)} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-surface hover:text-sale" aria-label={`${i.name} ürününü kaldır`}>
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <form onSubmit={submit} className="rounded-[var(--radius-xl2)] bg-surface p-5 sm:p-6" aria-labelledby="teslimat">
          <h2 id="teslimat" className="text-[20px] font-semibold tracking-tight">Teslimat bilgileri</h2>
          <p className="mt-1 text-[13.5px] text-muted">Online ödeme yoktur, üyelik gerekmez. Siparişiniz WhatsApp üzerinden onaylanır; ödeme IBAN’a havale/EFT ile yapılır, IBAN bilgisi WhatsApp’tan iletilir.</p>
          <div className="mt-5 space-y-3">
            <label className="block"><span className="label">Ad Soyad</span><input required minLength={3} autoComplete="name" className="input" {...field("name")} /></label>
            <label className="block"><span className="label">Telefon</span><input required type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" pattern="[0-9 +()\-]{10,}" className="input" {...field("phone")} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="label">İl</span><input required autoComplete="address-level1" className="input" {...field("city")} /></label>
              <label className="block"><span className="label">İlçe</span><input autoComplete="address-level2" className="input" {...field("district")} /></label>
            </div>
            <label className="block"><span className="label">Açık adres</span><textarea required minLength={10} rows={3} autoComplete="street-address" className="input h-auto py-3" {...field("address")} /></label>
            <label className="block"><span className="label">Not (isteğe bağlı)</span><input className="input" placeholder="Ör. araç şasi bilgisi, renk tercihi" {...field("note")} /></label>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-[17px]">
            <span>Toplam</span>
            <span className="font-semibold">{formatPrice(total)}</span>
          </div>
          {error ? <p className="mt-3 rounded-xl bg-sale/10 px-3 py-2 text-[14px] text-sale" role="alert">{error}</p> : null}
          <button disabled={pending} className="btn-whatsapp mt-4 h-13 w-full text-[16px]">
            <WhatsAppIcon size={20} /> {pending ? "Sipariş oluşturuluyor…" : "Siparişi WhatsApp ile Gönder"}
          </button>
          <p className="mt-3 text-center text-[12px] text-muted">Bilgileriniz yalnızca siparişinizi teslim etmek için kullanılır.</p>
        </form>
      </aside>
    </div>
  );
}
