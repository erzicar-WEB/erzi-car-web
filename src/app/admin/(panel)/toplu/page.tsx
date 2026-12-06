import { BulkImport } from "@/components/admin/bulk-import";
import { PageHead } from "@/components/admin/ui";

export default function BulkPage() {
  return (
    <>
      <PageHead title="Toplu ürün ekleme" desc="Excel’de hazırladığınız listeyi CSV olarak kaydedip yükleyin." />
      <BulkImport />
    </>
  );
}
