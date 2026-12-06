import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Yönetici Girişi", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-5">
      <div className="w-full max-w-[380px] rounded-[var(--radius-xl2)] bg-white p-7 shadow-lift">
        <Logo />
        <h1 className="mt-6 text-[22px] font-semibold tracking-tight">Yönetici girişi</h1>
        <p className="mt-1 text-[14px] text-muted">Panel yalnızca yetkili hesaplara açıktır.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
