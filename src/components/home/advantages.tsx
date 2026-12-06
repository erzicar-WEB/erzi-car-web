import type { Settings } from "@/lib/types";
import { ChatIcon, FitIcon, LayersIcon, ShieldIcon, TruckIcon } from "../ui/icons";

const ICONS: Record<string, typeof FitIcon> = { fit: FitIcon, layers: LayersIcon, truck: TruckIcon, chat: ChatIcon, shield: ShieldIcon };

export function Advantages({ items }: { items: Settings["advantages"] }) {
  if (!items?.length) return null;
  return (
    <section className="py-12 sm:py-16" aria-labelledby="avantajlar">
      <div className="container-x">
        <h2 id="avantajlar" className="section-title mb-8 max-w-[18ch]">Neden ERZİ?</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
