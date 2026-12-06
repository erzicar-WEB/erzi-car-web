import { BannerManager } from "@/components/admin/banner-manager";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Showcase() {
  const { db } = await requireAdmin();
  const [{ data: banners }, { data: ann }] = await Promise.all([
    db.from("banners").select("*").order("placement").order("sort"),
    db.from("site_settings").select("value").eq("key", "announcement").maybeSingle(),
  ]);
  return (
    <>
      <PageHead title="Ana Sayfa & Banner" desc="Üst duyuru şeridi, büyük ana görsel (hero) ve kampanya kartları." />
      <div className="space-y-10">
        <SettingsForm
          settingKey="announcement"
          title="Duyuru şeridi"
          initial={ann?.value ?? { enabled: false, text: "", url: "" }}
          fields={[
            { k: "enabled", label: "Göster", type: "bool" },
            { k: "text", label: "Metin" },
            { k: "url", label: "Bağlantı (isteğe bağlı, ör. /urunler?indirim=1)" },
          ]}
        />
        <BannerManager rows={banners ?? []} />
      </div>
    </>
  );
}
