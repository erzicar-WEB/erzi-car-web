"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteOrder, updateOrder } from "@/app/actions/admin";
import { ORDER_STATUS } from "./ui";

import { PAYMENT_STATUS_LABEL } from "@/lib/order-status";
import { ORDER_PAYMENT_STATUS, type OrderPaymentStatus as PayStatus } from "@/lib/payments";
export function OrderActions({ id, status, note, paymentStatus }: { id: string; status: string; note: string; paymentStatus: PayStatus }) {
  const [ps, setPs] = useState<PayStatus>(paymentStatus);
  const router = useRouter();
  const [s, setS] = useState(status);
  const [n, setN] = useState(note);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5">
      <h2 className="mb-3 text-[16px] font-semibold">Durum</h2>
      <select className="input" value={s} onChange={(e) => setS(e.target.value)}>
        {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <p className="mt-2 text-[12.5px] text-muted">“Onaylandı”, “Ödeme alındı”, “Kargoda” veya “Teslim edildi” durumuna geçince stok takibi yapılan ürünlerin stoğu düşer; iptalde geri eklenir.</p>
      <label className="mt-4 block">
        <span className="label">Ödeme durumu</span>
        <select className="input" value={ps} onChange={(e) => setPs(e.target.value as PayStatus)}>
          {ORDER_PAYMENT_STATUS.map((k) => <option key={k} value={k}>{PAYMENT_STATUS_LABEL[k]}</option>)}
        </select>
      </label>
      <label className="mt-4 block"><span className="label">Yönetici notu (müşteri görmez)</span><textarea rows={3} className="input h-auto py-3" value={n} onChange={(e) => setN(e.target.value)} /></label>
      {msg ? <p className="mt-2 text-[14px]" role="status">{msg}</p> : null}
      <button
        disabled={pending}
        onClick={() => start(async () => { const r = await updateOrder(id, { status: s, admin_note: n, payment_status: ps }); setMsg(r.ok ? "Kaydedildi" : r.error); router.refresh(); })}
        className="btn-primary mt-4 w-full"
      >
        Kaydet
      </button>
      <button
        disabled={pending}
        onClick={() => confirm("Sipariş kalıcı olarak silinecek ve geri alınamaz. Silinsin mi?") && start(async () => { const r = await deleteOrder(id); if (r.ok) router.replace("/admin/siparisler"); else setMsg(r.error); })}
        className="mt-2 w-full py-2 text-[14px] text-sale"
      >
        Siparişi sil
      </button>
    </section>
  );
}
