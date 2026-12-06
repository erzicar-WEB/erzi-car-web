"use client";
import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "../ui/icons";

export function WhatsAppFabLink({ href }: { href: string }) {
  const pathname = usePathname();
  // Ürün ve sepet sayfalarında mobilde alt satın alma çubuğu ile çakışmasın
  const hideMobile = pathname.startsWith("/urun/") || pathname === "/sepet";
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp ile yazın"
      className={`fixed right-4 bottom-[calc(70px+env(safe-area-inset-bottom))] z-30 h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-lift transition-transform hover:scale-105 active:scale-95 md:right-6 md:bottom-6 md:grid ${hideMobile ? "hidden" : "grid"}`}
    >
      <WhatsAppIcon size={28} />
    </a>
  );
}
