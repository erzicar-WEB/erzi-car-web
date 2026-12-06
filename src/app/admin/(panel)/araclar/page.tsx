import { VehicleManager } from "@/components/admin/vehicle-manager";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Vehicles() {
  const { db } = await requireAdmin();
  const { data } = await db.from("vehicle_brands").select("id, name, vehicle_models(id, name, product_fitments(count))").order("name");
  const brands = (data ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    models: (b.vehicle_models ?? [])
      .map((m) => ({ id: m.id, name: m.name, count: (m.product_fitments as unknown as { count: number }[])?.[0]?.count ?? 0 }))
      .sort((a, z) => a.name.localeCompare(z.name, "tr", { numeric: true })),
  }));
  return (
    <>
      <PageHead title="Araç uyumluluğu" desc="“Aracını seç” alanında görünen marka ve modeller. Ürünlere araç eklemek için ürün düzenleme ekranını kullanın." />
      <VehicleManager brands={brands} />
    </>
  );
}
