"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutCustomer } from "@/app/actions/account";

const ITEMS = [
  { href: "/hesabim", label: "Profilim" },
  { href: "/hesabim/siparisler", label: "Siparişlerim" },
  { href: "/hesabim/adresler", label: "Adreslerim" },
  { href: "/favoriler", label: "Favorilerim" },
  { href: "/hesabim/degerlendirmeler", label: "Değerlendirmelerim" },
  { href: "/hesabim/ayarlar", label: "Hesap ayarları" },
];

export function AccountNav() {
  const path = usePathname();
  const active = (h: string) => (h === "/hesabim" ? path === h : path.startsWith(h));
  return (
    <nav aria-label="Hesabım" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto overscroll-x-contain px-5 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
      {ITEMS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={active(i.href) ? "page" : undefined}
          className={`shrink-0 rounded-full px-4 py-2 text-[14.5px] lg:rounded-xl lg:px-3.5 lg:py-2.5 ${active(i.href) ? "bg-ink text-white lg:bg-surface lg:font-semibold lg:text-ink" : "bg-surface hover:bg-[#ebebef] lg:bg-transparent"}`}
        >
          {i.label}
        </Link>
      ))}
      <form action={signOutCustomer} className="shrink-0 lg:mt-2 lg:border-t lg:border-line lg:pt-2">
        <button className="rounded-full bg-surface px-4 py-2 text-[14.5px] text-sale lg:w-full lg:rounded-xl lg:bg-transparent lg:px-3.5 lg:py-2.5 lg:text-left">Çıkış yap</button>
      </form>
    </nav>
  );
}
