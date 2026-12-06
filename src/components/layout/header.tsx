"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "../ui/logo";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, ChevronRight, UserIcon } from "../ui/icons";
import { useCart } from "@/lib/cart";
import { SearchOverlay } from "./search-overlay";

type NavCat = { slug: string; name: string };

export function Header({ categories }: { categories: NavCat[] }) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const { count } = useCart();
  const pathname = usePathname();
  // Sayfa değişince menü ve arama kapanır (render sırasında önceki değere göre ayarlama; efekt zinciri yok).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenu(false);
    setSearch(false);
  }

  useEffect(() => {
    document.documentElement.style.overflow = menu || search ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menu, search]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const links = [
    { href: "/urunler", label: "Tüm Ürünler" },
    ...categories.slice(0, 3).map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })),
    { href: "/hakkimizda", label: "Hakkımızda" },
    { href: "/iletisim", label: "İletişim" },
  ];

  return (
    <>
      <header className="glass sticky top-0 z-40 border-b border-black/[0.06]">
        <div className="container-x flex h-14 items-center justify-between gap-4 lg:h-16">
          <Link href="/" aria-label="ERZİ Oto Aksesuar ana sayfa" className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Ana menü" className="hidden items-center gap-7 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={`text-[13.5px] transition-colors hover:text-ink ${pathname === l.href ? "text-ink" : "text-ink/70"}`}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="-mr-2 flex items-center">
            <button onClick={() => setSearch(true)} aria-label="Ara" className="grid h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-black/[0.04] hover:text-ink">
              <SearchIcon />
            </button>
            <Link href="/favoriler" aria-label="Favorilerim" className="hidden h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-black/[0.04] hover:text-ink sm:grid">
              <HeartIcon />
            </Link>
            {/* Mobilde Hesabım alt menüde; burada da gösterilirse 320 px'te başlık taşar. */}
            <Link href="/hesabim" aria-label="Hesabım" className="hidden h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-black/[0.04] hover:text-ink md:grid">
              <UserIcon />
            </Link>
            <Link href="/sepet" aria-label={`Sepet, ${count} ürün`} className="relative grid h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-black/[0.04] hover:text-ink">
              <BagIcon />
              {count > 0 ? (
                <span className="absolute top-1.5 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10.5px] font-semibold text-white animate-fade-in">{count > 99 ? "99+" : count}</span>
              ) : null}
            </Link>
            <button onClick={() => setMenu(true)} aria-label="Menüyü aç" aria-expanded={menu} className="grid h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-black/[0.04] lg:hidden">
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <div className="absolute inset-0 bg-white animate-fade-in">
            <div className="container-x flex h-14 items-center justify-between">
              <Logo />
              <button onClick={() => setMenu(false)} aria-label="Menüyü kapat" className="-mr-2 grid h-11 w-11 place-items-center rounded-full hover:bg-black/[0.04]">
                <CloseIcon />
              </button>
            </div>
            <nav className="container-x mt-4 flex flex-col" aria-label="Mobil menü">
              {[{ href: "/", label: "Ana Sayfa" }, ...links].map((l, i) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="flex items-center justify-between border-b border-line py-4 text-[22px] font-semibold tracking-tight animate-fade-up"
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  {l.label}
                  <ChevronRight size={18} className="text-muted" />
                </Link>
              ))}
            </nav>
          </div>
        </div>
      ) : null}

      {search ? <SearchOverlay onClose={() => setSearch(false)} /> : null}
    </>
  );
}

/** Önceden işlenen statik kabuk: yol bilgisi gelene kadar aynı görünümü korur (layout kayması olmaz). */
export function HeaderFallback() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-black/[0.06]">
      <div className="container-x flex h-14 items-center justify-between gap-4 lg:h-16">
        <Link href="/" aria-label="ERZİ Oto Aksesuar ana sayfa" className="shrink-0">
          <Logo />
        </Link>
        <div className="-mr-2 flex items-center">
          <span className="grid h-11 w-11 place-items-center text-ink/80"><SearchIcon /></span>
          <span className="hidden h-11 w-11 place-items-center text-ink/80 md:grid"><UserIcon /></span>
          <Link href="/sepet" aria-label="Sepet" className="grid h-11 w-11 place-items-center text-ink/80"><BagIcon /></Link>
          <span className="grid h-11 w-11 place-items-center text-ink/80 lg:hidden"><MenuIcon /></span>
        </div>
      </div>
    </header>
  );
}
