import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/supabase/env";
import "./globals.css";


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ERZİ Oto Aksesuar — Araca Özel 8D Havuzlu Oto Paspas", template: "%s · ERZİ Oto Aksesuar" },
  description: "Aracınıza özel kalıp, tam havuzlu EVA oto paspasları. Marka, model ve yılınıza uygun paspası seçin, WhatsApp ile kolayca sipariş verin.",
  applicationName: "ERZİ Oto Aksesuar",
  openGraph: { type: "website", locale: "tr_TR", siteName: "ERZİ Oto Aksesuar", url: SITE_URL },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: "ERZİ", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
