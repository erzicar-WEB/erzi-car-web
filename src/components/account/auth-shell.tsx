import Link from "next/link";

export function AuthShell({ title, desc, children, footer }: { title: string; desc?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-x flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-[420px]">
        <h1 className="text-[30px] font-semibold tracking-tight sm:text-[34px]">{title}</h1>
        {desc ? <p className="mt-2 text-[15px] text-muted-2">{desc}</p> : null}
        <div className="mt-6">{children}</div>
        {footer ? <div className="mt-6 border-t border-line pt-5 text-center text-[14.5px] text-muted-2">{footer}</div> : null}
        <p className="mt-6 text-center text-[13px] text-muted">
          Üye olmadan da alışveriş yapabilirsiniz. <Link href="/urunler" className="text-brand">Ürünlere göz atın</Link>
        </p>
      </div>
    </div>
  );
}
