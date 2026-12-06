"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { forgotPassword, resendConfirmation, signIn, signUp, updatePassword, type FormState } from "@/app/actions/account";

export function Notice({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-xl px-3.5 py-2.5 text-[14px] ${state.ok ? "bg-[#e6f6ea] text-ok" : "bg-sale/10 text-sale"}`}>
      {state.message}
    </p>
  );
}

function PasswordInput({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <input name={name} type={show ? "text" : "password"} required minLength={8} autoComplete={autoComplete} className="input pr-16" />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[12.5px] text-muted hover:text-ink">
          {show ? "Gizle" : "Göster"}
        </button>
      </span>
    </label>
  );
}

export function LoginForm({ next, error }: { next: string; error?: string }) {
  const [state, action, pending] = useActionState(signIn, error ? { ok: false, message: error } : null);
  const [resendState, resend, resending] = useActionState(resendConfirmation, null);
  const [email, setEmail] = useState("");
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <label className="block"><span className="label">E-posta</span><input name="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <PasswordInput name="password" label="Şifre" autoComplete="current-password" />
        <div className="text-right"><Link href="/sifremi-unuttum" className="text-[13.5px] text-brand">Şifremi unuttum</Link></div>
        <Notice state={state} />
        <button disabled={pending} className="btn-primary h-12 w-full text-[16px]">{pending ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      </form>
      {state && !state.ok && state.message.includes("doğrulanmadı") ? (
        <form action={resend} className="space-y-2">
          <input type="hidden" name="email" value={email} />
          <button disabled={resending || !email} className="btn-ghost h-11 w-full text-[14px]">Doğrulama e-postasını tekrar gönder</button>
          <Notice state={resendState} />
        </form>
      ) : null}
    </div>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, null);
  if (state?.ok && state.message) {
    return (
      <div className="space-y-4">
        <Notice state={state} />
        <p className="text-[14px] text-muted">E-posta gelmediyse istenmeyen (spam) klasörünü kontrol edin. Bağlantıyı bu cihazdaki tarayıcıda açmanız önerilir.</p>
        <Link href="/giris" className="btn-primary h-12 w-full text-[16px]">Giriş sayfasına git</Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Ad</span><input name="first_name" required minLength={2} maxLength={60} autoComplete="given-name" className="input" /></label>
        <label className="block"><span className="label">Soyad</span><input name="last_name" required minLength={2} maxLength={60} autoComplete="family-name" className="input" /></label>
      </div>
      <label className="block"><span className="label">Telefon</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" className="input" /></label>
      <label className="block"><span className="label">E-posta</span><input name="email" type="email" required autoComplete="email" className="input" /></label>
      <PasswordInput name="password" label="Şifre (en az 8 karakter, harf ve rakam)" autoComplete="new-password" />
      <PasswordInput name="password2" label="Şifre (tekrar)" autoComplete="new-password" />
      <label className="flex items-start gap-2.5 pt-1 text-[13.5px] leading-snug">
        <input type="checkbox" name="kvkk" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand)]" />
        <span>
          <Link href="/uyelik-ve-kvkk" target="_blank" className="text-brand underline">Üyelik koşulları ve KVKK aydınlatma metnini</Link> okudum, kabul ediyorum.
        </span>
      </label>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary h-12 w-full text-[16px]">{pending ? "Hesap oluşturuluyor…" : "Üye ol"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPassword, null);
  return (
    <form action={action} className="space-y-3">
      <label className="block"><span className="label">E-posta</span><input name="email" type="email" required autoComplete="email" className="input" /></label>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary h-12 w-full text-[16px]">{pending ? "Gönderiliyor…" : "Yenileme bağlantısı gönder"}</button>
    </form>
  );
}

export function PasswordForm({ submitLabel = "Şifreyi kaydet" }: { submitLabel?: string }) {
  const [state, action, pending] = useActionState(updatePassword, null);
  return (
    <form action={action} className="space-y-3">
      <PasswordInput name="password" label="Yeni şifre" autoComplete="new-password" />
      <PasswordInput name="password2" label="Yeni şifre (tekrar)" autoComplete="new-password" />
      <Notice state={state} />
      {state?.ok ? <Link href="/hesabim" className="btn-ghost h-11 w-full">Hesabıma git</Link> : null}
      <button disabled={pending} className="btn-primary h-12 w-full text-[16px]">{pending ? "Kaydediliyor…" : submitLabel}</button>
    </form>
  );
}
