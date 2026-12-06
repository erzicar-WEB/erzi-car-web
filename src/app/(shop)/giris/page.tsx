import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";
import { safeNext } from "@/lib/customer";

export const metadata: Metadata = { title: "Giriş yap", robots: { index: false } };

const ERRORS: Record<string, string> = {
  baglanti: "Bağlantı geçersiz veya süresi dolmuş. Bağlantıyı e-postayı istediğiniz tarayıcıda açın ya da yeniden isteyin.",
};

async function Form(props: PageProps<"/giris">) {
  const sp = await props.searchParams;
  const next = safeNext(sp.next);
  const hata = typeof sp.hata === "string" ? ERRORS[sp.hata] : undefined;
  return <LoginForm next={next} error={hata} />;
}

export default function LoginPage(props: PageProps<"/giris">) {
  return (
    <AuthShell title="Giriş yap" desc="Siparişlerinizi, adreslerinizi ve favorilerinizi görüntüleyin." footer={<>Hesabınız yok mu? <Link href="/kayit" className="font-medium text-brand">Üye olun</Link></>}>
      <Suspense fallback={<div className="skeleton h-64 w-full" />}>
        <Form {...props} />
      </Suspense>
    </AuthShell>
  );
}
