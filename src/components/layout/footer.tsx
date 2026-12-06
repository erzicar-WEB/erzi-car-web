import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS, getCategories, getSettings } from "@/lib/data";
import { Logo } from "../ui/logo";
import { InstagramIcon, MailIcon, PhoneIcon, PinIcon, TikTokIcon, WhatsAppIcon, YouTubeIcon } from "../ui/icons";
import { whatsappUrl } from "@/lib/whatsapp";

export async function Footer() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings, TAGS.catalog);
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const { contact, social } = settings;
  const cats = categories.filter((c) => (c.product_count ?? 0) > 0).slice(0, 6);
  return (
    <footer className="mt-10 bg-surface pb-24 text-[13px] text-muted-2 md:pb-0">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-[260px] leading-relaxed">Erzi, İnguşçada “kartal” demektir. Aracınız için güçlü, sade ve tam oturan aksesuarlar.</p>
          <div className="flex gap-2">
            {social.instagram ? (
              <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink hover:text-brand">
                <InstagramIcon />
              </a>
            ) : null}
            {social.tiktok ? (
              <a href={social.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink hover:text-brand">
                <TikTokIcon />
              </a>
            ) : null}
            {social.youtube ? (
              <a href={social.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink hover:text-brand">
                <YouTubeIcon />
              </a>
            ) : null}
          </div>
        </div>
        <div>
          <h2 className="mb-3 text-[13px] font-semibold text-ink">Alışveriş</h2>
          <ul className="space-y-2.5">
            <li><Link href="/urunler" className="hover:text-ink">Tüm Ürünler</Link></li>
            {cats.map((c) => (
              <li key={c.id}><Link href={`/kategori/${c.slug}`} className="hover:text-ink">{c.name}</Link></li>
            ))}
            <li><Link href="/urunler?renk=bej" className="hover:text-ink">Bej Koleksiyonu</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-[13px] font-semibold text-ink">Kurumsal</h2>
          <ul className="space-y-2.5">
            <li><Link href="/hakkimizda" className="hover:text-ink">Hakkımızda</Link></li>
            <li><Link href="/iletisim" className="hover:text-ink">İletişim</Link></li>
            <li><Link href="/uyelik-ve-kvkk" className="hover:text-ink">Üyelik ve KVKK</Link></li>
            <li><Link href="/sepet" className="hover:text-ink">Sepetim</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-[13px] font-semibold text-ink">İletişim</h2>
          <ul className="space-y-3">
            {contact.whatsapp ? (
              <li>
                <a href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-ink">
                  <WhatsAppIcon size={16} /> WhatsApp destek
                </a>
              </li>
            ) : null}
            {contact.phone ? (
              <li>
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-ink">
                  <PhoneIcon size={16} /> {contact.phone}
                </a>
              </li>
            ) : null}
            {contact.email ? (
              <li>
                <a href={`mailto:${contact.email}`} className="flex items-center gap-2 hover:text-ink">
                  <MailIcon size={16} /> {contact.email}
                </a>
              </li>
            ) : null}
            {contact.address ? (
              <li className="flex gap-2">
                <PinIcon size={16} className="mt-0.5 shrink-0" /> <span>{contact.address}</span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-black/[0.06]">
        <div className="container-x flex flex-col gap-2 py-5 text-[12px] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ERZİ Oto Aksesuar. Tüm hakları saklıdır.</p>
        </div>
      </div>
    </footer>
  );
}
