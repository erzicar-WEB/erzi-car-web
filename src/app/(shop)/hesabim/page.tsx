import Link from "next/link";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { ProfileForm } from "@/components/account/profile-forms";
import { requireCustomer } from "@/lib/customer";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";

async function Profile() {
  const { db, user } = await requireCustomer("/hesabim");
  const [{ data: c }, { data: last }] = await Promise.all([
    db.from("customers").select("first_name, last_name, phone").eq("id", user.id).maybeSingle(),
    db.from("orders").select("order_no, total, status, created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return (
    <>
      <h1 className="text-[28px] font-semibold tracking-tight sm:text-[34px]">Merhaba{c?.first_name ? `, ${c.first_name}` : ""}</h1>
      <p className="mt-1 text-[15px] break-all text-muted-2">{user.email}</p>
      {last ? (
        <Link href={`/hesabim/siparisler/${last.order_no}`} className="mt-6 flex items-center justify-between rounded-[var(--radius-card)] bg-surface p-4 text-[14.5px] hover:bg-[#ebebef]">
          <span>
            <span className="block text-[12.5px] text-muted">Son siparişiniz</span>
            <span className="font-semibold">{last.order_no}</span> · {formatDate(last.created_at)}
          </span>
          <span className="text-right">
            <span className="block font-semibold">{formatPrice(last.total)}</span>
            <span className="text-[13px] text-brand">{ORDER_STATUS_LABEL[last.status] ?? last.status}</span>
          </span>
        </Link>
      ) : null}
      <h2 className="mt-8 mb-4 text-[19px] font-semibold">Profil bilgilerim</h2>
      <ProfileForm initial={{ first_name: c?.first_name ?? "", last_name: c?.last_name ?? "", phone: c?.phone ?? "" }} email={user.email ?? ""} />
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Profile />
    </Suspense>
  );
}
