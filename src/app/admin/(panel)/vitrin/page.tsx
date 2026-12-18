import { BannerManager } from "@/components/admin/banner-manager";
import { VideoManager } from "@/components/admin/video-manager";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Showcase() {
  const { db } = await requireAdmin();
  const [{ data: banners }, { data: ann }, { data: vids }] = await Promise.all([
    db.from("banners").select("*").order("placement").order("sort"),
    db.from("site_settings").select("value").eq("key", "announcement").maybeSingle(),
    db.from("site_settings").select("value").eq("key", "videos").maybeSingle(),
  ]);
  return (
    <>
      <PageHead title="Ana Sayfa & Banner" desc="Üst duyuru şeridi, büyük ana görsel (hero), kampanya kartları ve videolar." />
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
        <VideoManager initial={Array.isArray(vids?.value) ? vids.value : []} />
      </div>
    </>
  );
}
