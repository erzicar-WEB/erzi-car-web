import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";

export const metadata: Metadata = { title: "Üye ol", robots: { index: false } };

export default function SignupPage() {
  return (
    <AuthShell title="Üye ol" desc="Siparişlerinizi takip edin, adreslerinizi kaydedin, favorilerinizi saklayın." footer={<>Zaten üye misiniz? <Link href="/giris" className="font-medium text-brand">Giriş yapın</Link></>}>
      <SignupForm />
    </AuthShell>
  );
}
