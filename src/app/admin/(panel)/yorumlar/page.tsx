import { ReviewModeration } from "@/components/admin/review-moderation";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

export default async function Reviews() {
  const { db } = await requireAdmin();
  const { data } = await db.from("reviews").select("id, author_name, rating, comment, is_approved, created_at, verified_purchase, photo_url, user_id, products(name, slug)").order("is_approved").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <PageHead title="Yorumlar" desc="Müşterilerin ürün sayfasından gönderdiği yorumlar. Yalnızca onayladıklarınız sitede görünür." />
      {data?.length ? <ReviewModeration rows={data as never} /> : <Empty>Henüz yorum yok.</Empty>}
    </>
  );
}
