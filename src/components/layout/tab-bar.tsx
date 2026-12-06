"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, CarIcon, GridIcon, HomeIcon, UserIcon } from "../ui/icons";
import { useCart } from "@/lib/cart";

/** Mobilde native uygulama hissi veren alt sekme çubuğu. */
export function TabBar() {
  const pathname = usePathname();
  const { count } = useCart();
  if (pathname.startsWith("/admin")) return null;
  const tabs = [
    { href: "/", label: "Ana Sayfa", icon: HomeIcon, active: pathname === "/" },
    { href: "/urunler", label: "Ürünler", icon: GridIcon, active: pathname.startsWith("/urunler") || pathname.startsWith("/kategori") || pathname.startsWith("/urun/") },
    { href: "/#aracini-sec", label: "Aracını Seç", icon: CarIcon, active: false },
    { href: "/sepet", label: "Sepet", icon: BagIcon, active: pathname === "/sepet", badge: count },
    { href: "/hesabim", label: "Hesabım", icon: UserIcon, active: pathname.startsWith("/hesabim") || pathname === "/giris" || pathname === "/kayit" || pathname === "/favoriler" },
  ];
  return (
    <nav aria-label="Alt menü" className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, icon: Icon, active, badge }) => (
          <li key={href}>
            <Link href={href} className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${active ? "text-brand" : "text-muted-2"}`} aria-current={active ? "page" : undefined}>
              <span className="relative">
                <Icon size={23} />
                {badge ? <span className="absolute -top-1 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">{badge}</span> : null}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
