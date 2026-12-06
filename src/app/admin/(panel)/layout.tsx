import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Yönetim Paneli", robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
      <AdminNav email={user.email ?? ""} />
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">{children}</div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><div className="skeleton h-8 w-40" /></div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
