import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { requireCustomer } from "@/lib/customer";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-status";

export const metadata: Metadata = { title: "Siparişlerim" };

async function Orders() {
  const { db } = await requireCustomer("/hesabim/siparisler");
  // RLS: yalnızca bu kullanıcının siparişleri döner.
  const { data } = await db.from("orders").select("order_no, total, status, payment_status, payment_method, created_at, order_items(quantity)").order("created_at", { ascending: false }).limit(100);
  if (!data?.length) {
    return (
      <div className="rounded-[var(--radius-card)] bg-surface p-6 text-[15px] text-muted-2">
        Henüz üye hesabınızla verilmiş bir siparişiniz yok. Üye olmadan verdiğiniz siparişler güvenlik nedeniyle hesabınıza otomatik bağlanmaz.
        <div className="mt-4"><Link href="/urunler" className="btn-primary h-11 px-6">Alışverişe başla</Link></div>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
      {data.map((o) => (
        <li key={o.order_no}>
          <Link href={`/hesabim/siparisler/${o.order_no}`} className="flex items-center justify-between gap-3 px-4 py-4 hover:bg-surface">
            <span>
              <span className="block text-[15px] font-semibold">{o.order_no}</span>
              <span className="text-[13px] text-muted">{formatDate(o.created_at)} · {(o.order_items as { quantity: number }[]).reduce((s, i) => s + i.quantity, 0)} ürün</span>
            </span>
            <span className="text-right">
              <span className="block text-[15px] font-semibold">{formatPrice(o.total)}</span>
              <span className="block text-[12.5px] text-brand">{ORDER_STATUS_LABEL[o.status] ?? o.status}</span>
              <span className="block text-[12px] text-muted">{PAYMENT_STATUS_LABEL[o.payment_status] ?? ""}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function OrdersPage() {
  return (
    <>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight sm:text-[34px]">Siparişlerim</h1>
      <Suspense fallback={<AccountSkeleton />}>
        <Orders />
      </Suspense>
    </>
  );
}
