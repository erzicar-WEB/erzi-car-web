"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [error, setError] = useState<string | null>(sp.get("hata") === "yetki" ? "Bu hesabın yönetici yetkisi yok." : null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const { error } = await browserClient().auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    setPending(false);
    if (error) {
      setError("E-posta veya şifre hatalı.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <label className="block"><span className="label">E-posta</span><input name="email" type="email" required autoComplete="username" className="input" /></label>
      <label className="block"><span className="label">Şifre</span><input name="password" type="password" required autoComplete="current-password" className="input" /></label>
      {error ? <p className="text-[14px] text-sale" role="alert">{error}</p> : null}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Giriş yapılıyor…" : "Giriş yap"}</button>
    </form>
  );
}
