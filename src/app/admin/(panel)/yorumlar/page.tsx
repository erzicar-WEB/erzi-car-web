import { ReviewModeration } from "@/components/admin/review-moderation";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Reviews() {
  const { db } = await requireAdmin();
  const { data } = await db.from("reviews").select("id, author_name, rating, comment, is_approved, created_at, verified_purchase, photo_url, photo_path, user_id, products(name, slug)").order("is_approved").order("created_at", { ascending: false }).limit(300);
  // Onaysız fotoğraflar özel depoda: yalnızca yöneticiye 10 dakikalık imzalı bağlantıyla gösterilir.
  const paths = (data ?? []).map((r) => r.photo_path).filter((p): p is string => !!p);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await db.storage.from("review-photos").createSignedUrls(paths, 600);
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
  }
  const rows = (data ?? []).map((r) => ({ ...r, preview: r.photo_url ?? (r.photo_path ? signed.get(r.photo_path) ?? null : null) }));
  return (
    <>
      <PageHead title="Yorumlar" desc="Müşterilerin ürün sayfasından gönderdiği yorumlar. Yalnızca onayladıklarınız sitede görünür." />
      {data?.length ? <ReviewModeration rows={rows as never} /> : <Empty>Henüz yorum yok.</Empty>}
    </>
  );
}
