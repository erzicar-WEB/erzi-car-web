import type { Metadata } from "next";
import Link from "next/link";
import { EagleMark } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "Erzi, İnguşçada kartal demektir. ERZİ Oto Aksesuar; araca özel, kaliteli ve işlevsel oto aksesuarları sunar.",
  alternates: { canonical: "/hakkimizda" },
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-surface">
        <div className="container-x flex flex-col items-center py-20 text-center sm:py-28">
          <EagleMark className="h-16 w-16 text-ink" />
          <p className="eyebrow mt-6">Hakkımızda</p>
          <h1 className="display-title mt-3 max-w-[16ch]">Erzi, kartal demek.</h1>
          <p className="mt-5 max-w-[46ch] text-[18px] leading-relaxed text-ink/70 sm:text-[21px]">
            İnguşçada “kartal” anlamına gelen Erzi; güç, özgürlük ve güveni temsil ediyor. Aracınız için de aynısını istiyoruz.
          </p>
        </div>
      </section>
      <section className="container-x grid gap-10 py-16 sm:grid-cols-3 sm:py-20">
        {[
          { t: "Araca özel", d: "Paspaslarımız araca özel kalıpla üretilir; zemine tam oturur, kaymaz ve kenarlara kadar korur." },
          { t: "Sade ve işlevsel", d: "Gereksiz süs yok. Su geçirmez, koku yapmayan, kolay temizlenen malzemeler." },
          { t: "Yakın destek", d: "Arnavutköy / İstanbul’daki depomuzdan Türkiye geneline gönderim yapıyor, WhatsApp’tan birebir yardımcı oluyoruz." },
        ].map((x) => (
          <div key={x.t}>
            <h2 className="text-[21px] font-semibold tracking-tight">{x.t}</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-muted-2">{x.d}</p>
          </div>
        ))}
      </section>
      <section className="container-x pb-16 text-center">
        <Link href="/urunler" className="btn-primary h-12 px-8 text-[16px]">Ürünleri keşfet</Link>
      </section>
    </>
  );
}
