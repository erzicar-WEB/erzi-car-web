import Link from "next/link";

export function PageHead({ title, desc, action }: { title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight sm:text-[32px]">{title}</h1>
        {desc ? <p className="mt-1 text-[14.5px] text-muted">{desc}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const body = (
    <div className="h-full rounded-[var(--radius-card)] bg-surface p-5 transition-colors hover:bg-[#efeff2]">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-[28px] font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-[12.5px] text-muted">{hint}</p> : null}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "Yeni", cls: "bg-brand-soft text-brand" },
  confirmed: { label: "Onaylandı", cls: "bg-[#fff4e0] text-[#a05a00]" },
  paid: { label: "Ödeme alındı", cls: "bg-[#e3f5f7] text-[#00727f]" },
  shipped: { label: "Kargoda", cls: "bg-[#efe8ff] text-[#5b2fc0]" },
  delivered: { label: "Teslim edildi", cls: "bg-[#e6f6ea] text-ok" },
  cancelled: { label: "İptal", cls: "bg-surface text-muted" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUS[status] ?? { label: status, cls: "bg-surface" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${s.cls}`}>{s.label}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[var(--radius-card)] bg-surface px-6 py-12 text-center text-[15px] text-muted">{children}</div>;
}
