"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/actions/admin";
import { Logo } from "../ui/logo";
import { MenuIcon, CloseIcon } from "../ui/icons";

export const ADMIN_LINKS = [
  { href: "/admin", label: "Genel Bakış" },
  { href: "/admin/siparisler", label: "Siparişler" },
  { href: "/admin/musteriler", label: "Müşteriler" },
  { href: "/admin/urunler", label: "Ürünler" },
  { href: "/admin/kategoriler", label: "Kategoriler" },
  { href: "/admin/araclar", label: "Araç Uyumluluğu" },
  { href: "/admin/kampanya", label: "Fiyat & Kampanya" },
  { href: "/admin/vitrin", label: "Ana Sayfa & Banner" },
  { href: "/admin/yorumlar", label: "Yorumlar" },
  { href: "/admin/toplu", label: "Toplu Ürün Ekle" },
  { href: "/admin/ayarlar", label: "Site Ayarları" },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const list = (
    <nav className="flex flex-col gap-0.5" aria-label="Yönetim menüsü">
      {ADMIN_LINKS.map((l) => (
        <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={`rounded-xl px-3 py-2.5 text-[14.5px] ${isActive(l.href) ? "bg-white font-semibold text-ink shadow-soft" : "text-ink/70 hover:bg-white/60 hover:text-ink"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
  const footer = (
    <div className="mt-6 border-t border-black/[0.06] pt-4 text-[13px]">
      <p className="truncate text-muted">{email}</p>
      <div className="mt-2 flex gap-3">
        <Link href="/" target="_blank" className="text-brand hover:underline">Siteyi aç</Link>
        <form action={signOut}><button className="text-muted hover:text-sale">Çıkış yap</button></form>
      </div>
    </div>
  );
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col overflow-y-auto bg-surface p-4 lg:flex">
        <Link href="/admin" className="mb-6 px-2 pt-2"><Logo /></Link>
        {list}
        <div className="mt-auto">{footer}</div>
      </aside>
      <header className="glass sticky top-0 z-40 flex h-14 items-center justify-between border-b border-black/[0.06] px-4 lg:hidden">
        <Link href="/admin"><Logo /></Link>
        <button onClick={() => setOpen(true)} aria-label="Menü" className="grid h-11 w-11 place-items-center"><MenuIcon /></button>
      </header>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} aria-label="Kapat" />
          <div className="absolute inset-y-0 left-0 w-[280px] overflow-y-auto bg-surface p-4 animate-fade-in">
            <div className="mb-4 flex items-center justify-between"><Logo /><button onClick={() => setOpen(false)} aria-label="Kapat" className="grid h-10 w-10 place-items-center"><CloseIcon /></button></div>
            {list}
            {footer}
          </div>
        </div>
      ) : null}
    </>
  );
}
