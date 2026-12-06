import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { AddressBook, type SavedAddress } from "@/components/account/profile-forms";
import { requireCustomer } from "@/lib/customer";

export const metadata: Metadata = { title: "Adreslerim" };

async function Addresses() {
  const { db, user } = await requireCustomer("/hesabim/adresler");
  const [{ data }, { data: c }] = await Promise.all([
    db.from("customer_addresses").select("*").order("is_default", { ascending: false }).order("created_at"),
    db.from("customers").select("first_name, last_name, phone").eq("id", user.id).maybeSingle(),
  ]);
  const list: SavedAddress[] = (data ?? []).map((a) => ({
    id: a.id, title: a.title, full_name: a.full_name, phone: a.phone, city: a.city, district: a.district, neighborhood: a.neighborhood,
    street: a.street, building_no: a.building_no ?? "", apartment_no: a.apartment_no ?? "", address_note: a.address_note ?? "", is_default: a.is_default,
  }));
  return <AddressBook addresses={list} defaults={{ full_name: [c?.first_name, c?.last_name].filter(Boolean).join(" "), phone: c?.phone ?? "" }} />;
}

export default function AddressesPage() {
  return (
    <>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight sm:text-[34px]">Adreslerim</h1>
      <Suspense fallback={<AccountSkeleton />}>
        <Addresses />
      </Suspense>
    </>
  );
}
