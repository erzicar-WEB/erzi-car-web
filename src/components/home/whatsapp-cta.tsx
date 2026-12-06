import { whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "../ui/icons";

export function WhatsAppCta({ number }: { number: string }) {
  if (!number) return null;
  return (
    <section className="py-10">
      <div className="container-x">
        <div className="flex flex-col items-start gap-6 rounded-[var(--radius-xl2)] bg-ink px-7 py-10 text-white sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div>
            <h2 className="text-[26px] leading-tight font-semibold tracking-tight sm:text-[32px]">Aracını bulamadın mı?</h2>
            <p className="mt-2 max-w-[44ch] text-[15.5px] text-white/70">Marka, model ve yılını WhatsApp’tan yaz; uygun paspası birlikte bulalım.</p>
          </div>
          <a
            href={whatsappUrl(number, "Merhaba, aracım için uygun paspas arıyorum. Marka / model / yıl: ")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp h-12 shrink-0 px-7 text-[16px]"
          >
            <WhatsAppIcon size={20} /> WhatsApp’tan Yaz
          </a>
        </div>
      </div>
    </section>
  );
}
