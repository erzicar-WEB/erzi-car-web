import { AdvantagesForm } from "@/components/admin/advantages-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function SettingsPage() {
  const { db } = await requireAdmin();
  const { data } = await db.from("site_settings").select("key, value");
  const get = (k: string) => (data?.find((r) => r.key === k)?.value ?? {}) as Record<string, unknown>;
  return (
    <>
      <PageHead title="Site ayarları" desc="İletişim bilgileri, sosyal medya ve “Neden ERZİ?” bölümü." />
      <div className="space-y-8">
        <SettingsForm
          settingKey="contact"
          title="İletişim"
          initial={get("contact")}
          fields={[
            { k: "whatsapp", label: "WhatsApp numarası (ülke koduyla, ör. 905393398099)" },
            { k: "phone", label: "Telefon (görünen)" },
            { k: "email", label: "E-posta" },
            { k: "address", label: "Adres (depodan teslimde müşteriye gösterilir)", type: "textarea" },
            { k: "maps_url", label: "Depo konumu – Google Maps bağlantısı (isteğe bağlı; boşsa adresle aranır)" },
            { k: "hours", label: "Çalışma saatleri (satırları · ile ayırın)" },
          ]}
        />
        <SettingsForm
          settingKey="social"
          title="Sosyal medya"
          initial={get("social")}
          fields={[
            { k: "instagram", label: "Instagram adresi" },
            { k: "tiktok", label: "TikTok adresi" },
            { k: "youtube", label: "YouTube adresi" },
          ]}
        />
        <AdvantagesForm initial={(data?.find((r) => r.key === "advantages")?.value ?? []) as { icon: string; title: string; text: string }[]} />
      </div>
    </>
  );
}
