import { LOGO_COLOR, LOGO_H, LOGO_PATH, LOGO_W } from "./logo-path";

/**
 * ERZİ kartal işareti (orijinal logo, SVG). En-boy oranı viewBox ile korunur: yalnızca yüksekliği verin.
 * `mono` verilirse renk `currentColor` olur (ör. silik arka plan süsü için).
 */
export function EagleMark({ className = "", title, mono = false }: { className?: string; title?: string; mono?: boolean }) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_W} ${LOGO_H}`}
      className={className}
      style={{ aspectRatio: `${LOGO_W} / ${LOGO_H}` }}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path fill={mono ? "currentColor" : LOGO_COLOR} fillRule="evenodd" d={LOGO_PATH} />
    </svg>
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <EagleMark className="h-[26px] w-auto shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={`text-[19px] font-bold tracking-[0.14em] ${inverted ? "text-white" : "text-ink"}`}>ERZİ</span>
        <span className={`mt-[3px] text-[8.5px] font-semibold tracking-[0.26em] ${inverted ? "text-white/60" : "text-muted"}`}>OTO AKSESUAR</span>
      </span>
    </span>
  );
}
