"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { deleteAccount, deleteAddress, saveAddress, updateProfile, type AddressInput } from "@/app/actions/account";
import { AddressFields, EMPTY_ADDRESS } from "../shop/location-picker";
import { Notice } from "./auth-forms";

export function ProfileForm({ initial, email }: { initial: { first_name: string; last_name: string; phone: string }; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="max-w-[520px] space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Ad</span><input name="first_name" defaultValue={initial.first_name} required minLength={2} maxLength={60} autoComplete="given-name" className="input" /></label>
        <label className="block"><span className="label">Soyad</span><input name="last_name" defaultValue={initial.last_name} required minLength={2} maxLength={60} autoComplete="family-name" className="input" /></label>
      </div>
      <label className="block"><span className="label">Telefon</span><input name="phone" type="tel" defaultValue={initial.phone} autoComplete="tel" className="input" /></label>
      <label className="block"><span className="label">E-posta</span><input value={email} readOnly disabled className="input opacity-70" /></label>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary h-11 px-7">{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  const [open, setOpen] = useState(false);
  if (!open) return <button onClick={() => setOpen(true)} className="rounded-full px-4 py-2.5 text-[14.5px] text-sale ring-1 ring-sale/30 hover:bg-sale/5">Hesabımı sil</button>;
  return (
    <form action={action} className="max-w-[520px] space-y-3 rounded-[var(--radius-card)] border border-sale/30 bg-sale/5 p-5">
      <p className="text-[14.5px]">
        Hesabınız kalıcı olarak silinir: profiliniz, kayıtlı adresleriniz ve favorileriniz silinir; oturumunuz kapanır. Geçmiş siparişler yasal saklama
        süresi boyunca hesabınızdan ayrılmış olarak tutulur. <strong>Bu işlem geri alınamaz.</strong>
      </p>
      <label className="block"><span className="label">Onaylamak için SİL yazın</span><input name="confirm" required autoComplete="off" className="input" /></label>
      <Notice state={state} />
      <div className="flex gap-2">
        <button disabled={pending} className="h-11 rounded-full bg-sale px-6 text-[15px] font-semibold text-white">{pending ? "Siliniyor…" : "Hesabı kalıcı olarak sil"}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost h-11 px-5">Vazgeç</button>
      </div>
    </form>
  );
}

export type SavedAddress = Required<Omit<AddressInput, "id">> & { id: string };

export function AddressBook({ addresses, defaults }: { addresses: SavedAddress[]; defaults: { full_name: string; phone: string } }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AddressInput | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  const blank = (): AddressInput => ({ title: "Ev", ...defaults, ...EMPTY_ADDRESS, is_default: addresses.length === 0 });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.city || !editing.district) return setMsg({ ok: false, message: "Listeden il ve ilçe seçin." });
    start(async () => {
      const r = await saveAddress(editing);
      setMsg(r);
      if (r?.ok) {
        setEditing(null);
        router.refresh();
      }
    });
  };

  if (editing) {
    const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement>) => setEditing({ ...editing, [k]: e.target.value });
    return (
      <form onSubmit={save} className="max-w-[560px] space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block"><span className="label">Adres başlığı</span><input required maxLength={40} className="input" value={editing.title} onChange={set("title")} placeholder="Ev, İş…" /></label>
          <label className="block"><span className="label">Telefon</span><input required type="tel" className="input" value={editing.phone} onChange={set("phone")} /></label>
        </div>
        <label className="block"><span className="label">Alıcı adı soyadı</span><input required minLength={3} maxLength={100} className="input" value={editing.full_name} onChange={set("full_name")} /></label>
        <AddressFields value={editing} onChange={(v) => setEditing({ ...editing, ...v })} />
        <label className="flex items-center gap-2.5 text-[14.5px]">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={editing.is_default} onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} />
          Varsayılan teslimat adresi
        </label>
        <Notice state={msg} />
        <div className="flex flex-wrap gap-2">
          <button disabled={pending} className="btn-primary h-11 px-7">{pending ? "Kaydediliyor…" : "Adresi kaydet"}</button>
          <button type="button" onClick={() => { setEditing(null); setMsg(null); }} className="btn-ghost h-11 px-5">Vazgeç</button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <Notice state={msg} />
      {addresses.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-card)] border border-line p-4 text-[14.5px]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{a.title}</p>
                {a.is_default ? <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand">Varsayılan</span> : null}
              </div>
              <p className="mt-1 break-words">{a.full_name} · {a.phone}</p>
              <p className="mt-1 break-words text-ink/75">
                {a.neighborhood} Mah., {a.street}{a.building_no ? `, No: ${a.building_no}` : ""}{a.apartment_no ? `, D: ${a.apartment_no}` : ""}
                <br />{a.district} / {a.city}
              </p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => { setMsg(null); setEditing({ ...a }); }} className="btn-ghost h-9 px-4 text-[13.5px]">Düzenle</button>
                <button
                  disabled={pending}
                  onClick={() => confirm("Bu adres silinsin mi?") && start(async () => { setMsg(await deleteAddress(a.id)); router.refresh(); })}
                  className="h-9 rounded-full px-4 text-[13.5px] text-sale hover:bg-sale/5"
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-[var(--radius-card)] bg-surface p-5 text-[14.5px] text-muted-2">Kayıtlı adresiniz yok. Adres eklerseniz siparişte tek dokunuşla seçebilirsiniz.</p>
      )}
      <button onClick={() => { setMsg(null); setEditing(blank()); }} className="btn-primary h-11 px-6">+ Yeni adres ekle</button>
    </div>
  );
}
