"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { createOrder, quoteCart, type Quote } from "@/app/actions/shop";
import { cart, lineKey, useCart, type CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { COLOR_LABEL, HEEL_LABEL, MAT_LABEL, PATTERN_LABEL, PAYMENT_LABEL, type Payment } from "@/lib/pricing";
import { orderMessage, whatsappUrl } from "@/lib/whatsapp";
import { BagIcon, CheckIcon, MinusIcon, PlusIcon, TrashIcon, WhatsAppIcon } from "../ui/icons";
import { MatArt } from "./mat-art";
import { usePricing } from "./pricing-context";
import { browserClient } from "@/lib/supabase/browser";

type Saved = AddressValue & { id: string; title: string; full_name: string; phone: string; is_default: boolean };
import { AddressFields, EMPTY_ADDRESS, type AddressValue } from "./location-picker";

type Form = { name: string; phone: string; email: string; note: string };
const EMPTY: Form = { name: "", phone: "", email: "", note: "" };

const pickAddr = (a: AddressValue): AddressValue => ({ city: a.city, district: a.district, neighborhood: a.neighborhood, street: a.street, building_no: a.building_no ?? "", apartment_no: a.apartment_no ?? "", address_note: a.address_note ?? "" });
const toInput = (items: CartItem[]) => items.map((i) => ({ product_id: i.productId, quantity: i.quantity, color: i.color, heel: i.heel, mat_type: i.mat }));
const optionsOf = (i: Pick<CartItem, "pattern" | "color" | "heel" | "mat">) =>
  [i.pattern ? PATTERN_LABEL[i.pattern] : null, COLOR_LABEL[i.color], i.mat === "halili" ? MAT_LABEL.halili : HEEL_LABEL[i.heel]].filter(Boolean).join(" · ");

function messageFrom(q: Quote, payment: Payment, siteUrl: string, orderNo?: string) {
  return orderMessage({
    orderNo,
    payment,
    lines: q.lines.map((l) => ({ vehicle: l.vehicle, name: l.name, pattern: l.pattern, color: l.color, heel: l.heel, mat: l.mat_type, quantity: l.quantity, url: `${siteUrl}/urun/${l.slug}` })),
    productTotal: q.subtotal,
    codFee: q.cod_fee_total,
    total: q.total,
  });
}

export function CartView({ whatsapp, siteUrl }: { whatsapp: string; siteUrl: string }) {
  const { items, count } = useCart();
  const { pricing } = usePricing();
  const [form, setForm] = useState<Form>(EMPTY);
  const [addr, setAddr] = useState<AddressValue>(EMPTY_ADDRESS);
  const [member, setMember] = useState<{ email: string } | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);

  // Üye ise profil ve kayıtlı adresleri doldur (RLS: yalnızca kendi kayıtları okunur).
  useEffect(() => {
    const db = browserClient();
    db.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) return;
      setMember({ email: u.email ?? "" });
      const [{ data: c }, { data: list }] = await Promise.all([
        db.from("customers").select("first_name, last_name, phone").eq("id", u.id).maybeSingle(),
        db.from("customer_addresses").select("*").order("is_default", { ascending: false }).order("created_at"),
      ]);
      const rows = ((list ?? []) as Saved[]).map((a) => ({ ...a, building_no: a.building_no ?? "", apartment_no: a.apartment_no ?? "", address_note: a.address_note ?? "" }));
      setSaved(rows);
      const d = rows[0];
      setForm((f) => ({
        ...f,
        email: f.email || (u.email ?? ""),
        name: f.name || d?.full_name || [c?.first_name, c?.last_name].filter(Boolean).join(" "),
        phone: f.phone || d?.phone || c?.phone || "",
      }));
      if (d) setAddr((a) => (a.city ? a : pickAddr(d)));
    });
  }, []);
  const [payment, setPayment] = useState<Payment>("iban");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ orderNo: string; url: string; payment: Payment } | null>(null);
  const [pending, start] = useTransition();

  const sig = JSON.stringify(toInput(items)) + payment;
  useEffect(() => {
    if (!items.length) return;
    let live = true;
    quoteCart(toInput(items), payment).then((r) => {
      if (!live) return;
      if (r.ok) { setQuote(r.data!); setQuoteError(null); } else { setQuote(null); setQuoteError(r.error); }
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  const lineOf = (i: CartItem) => quote?.lines.find((l) => l.product_id === i.productId && l.color === i.color && l.heel === (i.mat === "halili" ? "metal" : i.heel) && l.mat_type === i.mat);
  const showDiscount = !!quote?.history_verified && (quote?.discount_total ?? 0) > 0;

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!addr.city || !addr.district) {
      setError("Lütfen listeden il ve ilçe seçin.");
      return;
    }
    start(async () => {
      const res = await createOrder({ ...form, ...addr, payment, items: toInput(items) });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const { orderNo, quote: q } = res.data!;
      const text = messageFrom(q, payment, siteUrl, orderNo);
      const url = whatsappUrl(whatsapp, text);
      cart.clear();
      setDone({ orderNo, url, payment });
      const w = window.open(url, "_blank");
      if (!w) window.location.href = url;
    });
  };

  if (done) {
    return (
      <div className="mx-auto max-w-[520px] py-16 text-center animate-fade-up">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok text-white"><CheckIcon size={32} /></div>
        <h1 className="mt-6 text-[30px] font-semibold tracking-tight">Siparişiniz alındı</h1>
        <p className="mt-2 text-[16px] text-muted-2">
          Sipariş numaranız <strong className="text-ink">{done.orderNo}</strong>.{" "}
          {done.payment === "iban" ? "Siparişin onayı ve IBAN bilgisi için WhatsApp mesajını göndermeyi unutmayın." : "Siparişin onayı için WhatsApp mesajını göndermeyi unutmayın; ödemeyi teslimatta yapacaksınız."}
        </p>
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

  const waDirect = quote ? whatsappUrl(whatsapp, messageFrom(quote, payment, siteUrl)) : null;

  return (
    <div className="grid gap-10 py-8 lg:grid-cols-[1fr_400px] lg:gap-14 lg:py-12">
      <section aria-labelledby="sepet-baslik">
        <h1 id="sepet-baslik" className="text-[32px] font-semibold tracking-tight sm:text-[40px]">Sepetiniz</h1>
        <p className="mt-1 text-[15px] text-muted">{count} ürün</p>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {items.map((i) => {
            const k = lineKey(i);
            const l = lineOf(i);
            return (
              <li key={k} className="flex gap-4 py-5">
                <Link href={`/urun/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-28 sm:w-28">
                  {i.image ? <Image src={i.image} alt="" fill sizes="112px" className="object-cover" /> : <MatArt />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/urun/${i.slug}`} className="line-clamp-2 text-[15px] leading-snug font-medium hover:text-brand">{i.name}</Link>
                  <p className="mt-0.5 text-[13px] text-muted">{optionsOf(i)}</p>
                  {l ? (
                    <p className="mt-0.5 text-[13px] text-muted">
                      Birim: {formatPrice(l.unit)}
                      {showDiscount && l.discount > 0 ? <span className="ml-1.5 line-through">{formatPrice(l.normal)}</span> : null}
                    </p>
                  ) : null}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex h-10 items-center rounded-full bg-surface">
                      <button onClick={() => cart.setQty(k, i.quantity - 1)} className="grid h-10 w-10 place-items-center" aria-label="Azalt"><MinusIcon size={16} /></button>
                      <span className="w-6 text-center text-[15px] font-semibold tabular-nums">{i.quantity}</span>
                      <button onClick={() => cart.setQty(k, i.quantity + 1)} className="grid h-10 w-10 place-items-center" aria-label="Artır"><PlusIcon size={16} /></button>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[16px] font-semibold">{l ? formatPrice(l.unit * l.quantity) : "…"}</span>
                      <button onClick={() => cart.remove(k)} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-surface hover:text-sale" aria-label={`${i.name} ürününü kaldır`}>
                        <TrashIcon size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <form onSubmit={submit} className="rounded-[var(--radius-xl2)] bg-surface p-5 sm:p-6" aria-labelledby="teslimat">
          <fieldset>
            <legend className="text-[20px] font-semibold tracking-tight">Ödeme yöntemi</legend>
            <div className="mt-3 grid gap-2">
              {(["iban", "kapida"] as Payment[]).map((m) => (
                <label key={m} className={`flex cursor-pointer items-center justify-between rounded-2xl border bg-white px-4 py-3 text-[15px] transition ${payment === m ? "border-brand ring-1 ring-brand" : "border-line"}`}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="payment" value={m} checked={payment === m} onChange={() => setPayment(m)} className="accent-[var(--color-brand)]" />
                    {PAYMENT_LABEL[m]}
                  </span>
                  <span className="text-[13px] text-muted">{m === "kapida" ? `+${formatPrice(pricing.cod_fee)} / set` : "Ek ücret yok"}</span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] text-muted">Online ödeme yoktur. IBAN bilgisi sipariş sonrası WhatsApp’tan iletilir.</p>
          </fieldset>

          <h2 id="teslimat" className="mt-6 text-[20px] font-semibold tracking-tight">Teslimat bilgileri</h2>
          {member ? (
            saved.length ? (
              <label className="mt-3 block">
                <span className="label">Kayıtlı adreslerim</span>
                <select
                  className="input"
                  defaultValue={saved[0].id}
                  onChange={(e) => {
                    const a = saved.find((x) => x.id === e.target.value);
                    if (a) {
                      setAddr(pickAddr(a));
                      setForm((f) => ({ ...f, name: a.full_name, phone: a.phone }));
                    }
                  }}
                >
                  {saved.map((a) => <option key={a.id} value={a.id}>{a.title} — {a.district} / {a.city}</option>)}
                </select>
              </label>
            ) : (
              <p className="mt-2 text-[13px] text-muted"><Link href="/hesabim/adresler" className="text-brand">Adres kaydederek</Link> sonraki siparişlerinizi hızlandırabilirsiniz.</p>
            )
          ) : (
            <p className="mt-2 text-[13px] text-muted">Üye olmadan sipariş verebilirsiniz. <Link href="/giris?next=/sepet" className="text-brand">Giriş yapın</Link> veya <Link href="/kayit" className="text-brand">üye olun</Link>, siparişlerinizi takip edin.</p>
          )}
          <div className="mt-4 space-y-3">
            <label className="block"><span className="label">Ad Soyad</span><input required minLength={3} autoComplete="name" className="input" {...field("name")} /></label>
            <label className="block"><span className="label">Telefon</span><input required type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" pattern="[0-9 +()\-]{10,}" className="input" {...field("phone")} /></label>
            <label className="block"><span className="label">E-posta (isteğe bağlı)</span><input type="email" autoComplete="email" className="input" {...field("email")} /></label>
            <AddressFields value={addr} onChange={setAddr} />
            <label className="block"><span className="label">Not (isteğe bağlı)</span><input className="input" placeholder="Ör. araç şasi bilgisi" {...field("note")} /></label>
          </div>

          <dl className="mt-6 space-y-1.5 border-t border-line pt-4 text-[15px]" aria-live="polite">
            {quote ? (
              <>
                {showDiscount ? (
                  <>
                    <div className="flex justify-between"><dt className="text-muted-2">Normal fiyat</dt><dd className="line-through text-muted">{formatPrice(quote.normal_total)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted-2">Kampanya indirimi</dt><dd className="text-sale">−{formatPrice(quote.discount_total)}</dd></div>
                  </>
                ) : null}
                <div className="flex justify-between"><dt className="text-muted-2">Ürün toplamı</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-2">Ödeme yöntemi</dt><dd>{PAYMENT_LABEL[payment]}</dd></div>
                {quote.cod_fee_total > 0 ? <div className="flex justify-between"><dt className="text-muted-2">Kapıda ödeme farkı</dt><dd>{formatPrice(quote.cod_fee_total)}</dd></div> : null}
                <div className="flex justify-between"><dt className="text-muted-2">Kargo</dt><dd className="text-ok">Ücretsiz</dd></div>
                <div className="flex justify-between pt-2 text-[18px] font-semibold"><dt>Genel toplam</dt><dd>{formatPrice(quote.total)}</dd></div>
              </>
            ) : quoteError ? (
              <p className="rounded-xl bg-sale/10 px-3 py-2 text-[14px] text-sale" role="alert">{quoteError}</p>
            ) : (
              <div className="skeleton h-6 w-full" />
            )}
          </dl>
          {error ? <p className="mt-3 rounded-xl bg-sale/10 px-3 py-2 text-[14px] text-sale" role="alert">{error}</p> : null}
          <button disabled={pending || !quote} className="btn-primary mt-4 h-13 w-full text-[16px]">
            {pending ? "Sipariş oluşturuluyor…" : "Siparişi oluştur ve WhatsApp’a gönder"}
          </button>
          {waDirect ? (
            <a href={waDirect} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-3 h-12 w-full text-[15px]">
              <WhatsAppIcon size={19} /> WhatsApp’tan sipariş ver
            </a>
          ) : null}
          <p className="mt-3 text-center text-[12px] text-muted">Bilgileriniz yalnızca siparişinizi teslim etmek için kullanılır.</p>
        </form>
      </aside>
    </div>
  );
}
