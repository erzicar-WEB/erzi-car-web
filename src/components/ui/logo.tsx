/** ERZİ — İnguşça "kartal". Minimal kartal başı işareti + kelime markası. */
export function EagleMark({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M7 45C7 24.5 14.5 7 29 7c7.2 0 12.8 4 15.6 10.6 1.1 2.7.6 6-1.6 7.9-.4-2.8-2.3-4.5-5.2-4.5h-6.4c-3.3 0-5.1 2.3-5.1 5.6 0 6.6 2.9 13 7.3 18.4H7Zm25.7-27.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z"
      />
      <path fill="none" stroke="var(--logo-cut, #fff)" strokeWidth="2.2" strokeLinecap="round" d="M14.5 31c3.5-1.2 6.6-3.6 8.6-7.2M12.5 38.5c4.6-1.1 8.6-3.6 11.1-7.6" />
    </svg>
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} style={{ ["--logo-cut" as string]: inverted ? "#111" : "#fff" }}>
      <EagleMark className={`h-7 w-7 ${inverted ? "text-white" : "text-ink"}`} />
      <span className="flex flex-col leading-none">
        <span className={`text-[19px] font-bold tracking-[0.14em] ${inverted ? "text-white" : "text-ink"}`}>ERZİ</span>
        <span className={`mt-[3px] text-[8.5px] font-semibold tracking-[0.26em] ${inverted ? "text-white/60" : "text-muted"}`}>OTO AKSESUAR</span>
      </span>
    </span>
  );
}
