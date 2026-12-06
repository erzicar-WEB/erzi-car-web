import type { Settings } from "@/lib/types";
import { ChatIcon, FitIcon, LayersIcon, ShieldIcon, TruckIcon } from "../ui/icons";
import type { SVGProps } from "react";

type IP = SVGProps<SVGSVGElement> & { size?: number };
const svg = (size = 22) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });
const CashIcon = ({ size, ...p }: IP) => (<svg {...svg(size)} {...p}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v5M17.5 9.5v5" /></svg>);
const SnowIcon = ({ size, ...p }: IP) => (<svg {...svg(size)} {...p}><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" /></svg>);

const ICONS: Record<string, typeof FitIcon> = { fit: FitIcon, layers: LayersIcon, truck: TruckIcon, chat: ChatIcon, shield: ShieldIcon, cash: CashIcon, snow: SnowIcon };

export function Advantages({ items }: { items: Settings["advantages"] }) {
  if (!items?.length) return null;
  return (
    <section className="py-12 sm:py-16" aria-labelledby="avantajlar">
      <div className="container-x">
        <h2 id="avantajlar" className="section-title mb-8 max-w-[18ch]">Neden ERZİ?</h2>
        <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
          {items.map((a) => {
            const Icon = ICONS[a.icon] ?? ShieldIcon;
            return (
              <div key={a.title} className="rounded-[var(--radius-card)] bg-surface p-6">
                <Icon size={28} className="text-brand" />
                <h3 className="mt-4 text-[17px] font-semibold">{a.title}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-2">{a.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
