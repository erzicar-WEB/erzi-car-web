import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";

export const metadata: Metadata = { title: "Şifremi unuttum", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Şifremi unuttum" desc="Kayıtlı e-posta adresinize şifre yenileme bağlantısı gönderelim." footer={<Link href="/giris" className="text-brand">Giriş sayfasına dön</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}
