import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { DeleteReviewButton } from "@/components/account/delete-review";
import { Stars } from "@/components/shop/stars";
import { requireCustomer } from "@/lib/customer";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Değerlendirmelerim" };

async function MyReviews() {
  const { db, user } = await requireCustomer("/hesabim/degerlendirmeler");
  const { data } = await db
    .from("reviews")
    .select("id, rating, comment, is_approved, verified_purchase, photo_path, created_at, product:products(name, slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as { id: string; rating: number; comment: string; is_approved: boolean; verified_purchase: boolean; photo_path: string | null; created_at: string; product: { name: string; slug: string } | null }[];
  if (!rows.length) {
    return <p className="rounded-[var(--radius-card)] bg-surface p-5 text-[14.5px] text-muted-2">Henüz değerlendirme yazmadınız. Satın aldığınız ürünün sayfasından değerlendirme yazabilirsiniz.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="rounded-[var(--radius-card)] border border-line p-4 text-[14.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {r.product ? <Link href={`/urun/${r.product.slug}`} className="font-semibold hover:text-brand">{r.product.name}</Link> : <span className="font-semibold">Genel</span>}
            <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${r.is_approved ? "bg-[#e6f6ea] text-ok" : "bg-brand-soft text-brand"}`}>{r.is_approved ? "Yayında" : "İnceleniyor"}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-[13px] text-muted">
            <Stars value={r.rating} size={14} /> {formatDate(r.created_at)} {r.verified_purchase ? <span className="text-ok">· Doğrulanmış alıcı</span> : null}
          </div>
          <p className="mt-2">{r.comment}</p>
          {r.photo_path ? <p className="mt-1 text-[13px] text-muted">Fotoğraf eklendi{r.is_approved ? "" : " (onaydan sonra görünür)"}</p> : null}
          <DeleteReviewButton id={r.id} />
        </li>
      ))}
    </ul>
  );
}

export default function MyReviewsPage() {
  return (
    <>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight sm:text-[34px]">Değerlendirmelerim</h1>
      <Suspense fallback={<AccountSkeleton />}>
        <MyReviews />
      </Suspense>
    </>
  );
}
