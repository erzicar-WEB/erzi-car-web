import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: { default: "Hesabım", template: "%s · Hesabım · ERZİ" }, robots: { index: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x py-6 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 hidden text-[13px] font-semibold tracking-wide text-muted uppercase lg:block">Hesabım</p>
          <Suspense fallback={<div className="h-10 lg:h-64" />}>
            <AccountNav />
          </Suspense>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

