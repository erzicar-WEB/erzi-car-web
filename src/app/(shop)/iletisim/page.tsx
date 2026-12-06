import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { whatsappUrl } from "@/lib/whatsapp";
import { MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "İletişim",
  description: "ERZİ Oto Aksesuar iletişim bilgileri: WhatsApp, telefon, e-posta ve mağaza adresi.",
  alternates: { canonical: "/iletisim" },
};

export default async function ContactPage() {
  const { contact } = await getSettings();
  const cards = [
    contact.whatsapp && { icon: WhatsAppIcon, title: "WhatsApp", value: contact.phone || contact.whatsapp, href: whatsappUrl(contact.whatsapp, "Merhaba,"), color: "text-whatsapp", external: true },
    contact.phone && { icon: PhoneIcon, title: "Telefon", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}`, color: "text-brand" },
    contact.email && { icon: MailIcon, title: "E-posta", value: contact.email, href: `mailto:${contact.email}`, color: "text-brand" },
  ].filter(Boolean) as { icon: typeof PhoneIcon; title: string; value: string; href: string; color: string; external?: boolean }[];

  return (
    <div className="container-x py-12 sm:py-20">
      <h1 className="display-title">İletişim</h1>
      <p className="mt-4 max-w-[44ch] text-[18px] text-ink/70">Aracınıza uygun ürünü seçmek, sipariş vermek veya bir sorunuz için bize ulaşın.</p>
      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <a key={c.title} href={c.href} target={c.external ? "_blank" : undefined} rel={c.external ? "noopener noreferrer" : undefined} className="group rounded-[var(--radius-card)] bg-surface p-6 transition-colors hover:bg-[#ededf0]">
            <c.icon size={28} className={c.color} />
            <h2 className="mt-4 text-[15px] text-muted">{c.title}</h2>
            <p className="mt-0.5 text-[18px] font-semibold break-all">{c.value}</p>
          </a>
        ))}
      </div>
      {contact.address ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[var(--radius-card)] bg-surface p-6">
            <PinIcon size={28} className="text-brand" />
            <h2 className="mt-4 text-[15px] text-muted">Mağaza ve depo</h2>
            <p className="mt-0.5 text-[17px] font-medium">{contact.address}</p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`} target="_blank" rel="noopener noreferrer" className="link-arrow mt-3">Haritada aç ›</a>
          </div>
          {contact.hours ? (
            <div className="rounded-[var(--radius-card)] bg-surface p-6">
              <h2 className="text-[15px] text-muted">Çalışma saatleri</h2>
              <ul className="mt-2 space-y-1 text-[16px]">
                {contact.hours.split("·").map((h) => <li key={h}>{h.trim()}</li>)}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
