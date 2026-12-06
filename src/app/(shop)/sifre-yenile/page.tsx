import type { Metadata } from "next";
import { PasswordForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";

export const metadata: Metadata = { title: "Yeni şifre", robots: { index: false } };

export default function ResetPage() {
  return (
    <AuthShell title="Yeni şifre belirleyin" desc="Yeni şifreniz en az 8 karakter olmalı ve harf ile rakam içermeli.">
      <PasswordForm />
    </AuthShell>
  );
}
