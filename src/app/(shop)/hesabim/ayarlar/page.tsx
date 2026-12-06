import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordForm } from "@/components/account/auth-forms";
import { DeleteAccountForm } from "@/components/account/profile-forms";
import { requireCustomer } from "@/lib/customer";

export const metadata: Metadata = { title: "Hesap ayarları" };

async function Guard({ children }: { children: React.ReactNode }) {
  await requireCustomer("/hesabim/ayarlar");
  return <>{children}</>;
}

export default function SettingsPage() {
  return (
    <>
      <h1 className="mb-6 text-[28px] font-semibold tracking-tight sm:text-[34px]">Hesap ayarları</h1>
      <Suspense fallback={<div className="skeleton h-64 w-full" />}>
        <Guard>
          <section className="max-w-[520px]">
            <h2 className="mb-3 text-[19px] font-semibold">Şifre değiştir</h2>
            <PasswordForm submitLabel="Şifreyi güncelle" />
          </section>
          <section className="mt-12 border-t border-line pt-8">
            <h2 className="mb-2 text-[19px] font-semibold">Hesabı sil</h2>
            <p className="mb-4 max-w-[520px] text-[14.5px] text-muted-2">Hesabınızı ve kişisel bilgilerinizi kalıcı olarak silebilirsiniz.</p>
            <DeleteAccountForm />
          </section>
        </Guard>
      </Suspense>
    </>
  );
}
