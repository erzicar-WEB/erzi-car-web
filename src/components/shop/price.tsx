import { discountPercent, formatPrice } from "@/lib/format";

export function Price({ price, compareAt, size = "md" }: { price: number; compareAt: number | null; size?: "md" | "lg" }) {
  const pct = discountPercent(price, compareAt);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={size === "lg" ? "text-[28px] font-semibold tracking-tight" : "text-[16px] font-semibold"}>{formatPrice(price)}</span>
      {pct > 0 ? (
        <>
          <span className={`${size === "lg" ? "text-[17px]" : "text-[13px]"} text-muted line-through`}>{formatPrice(compareAt)}</span>
          <span className={`${size === "lg" ? "text-[15px]" : "text-[12px]"} font-semibold text-sale`}>%{pct} indirim</span>
        </>
      ) : null}
    </div>
  );
}
