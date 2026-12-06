/** Görseli henüz yüklenmemiş ürünler için sade, markaya uygun paspas çizimi. */
export function MatArt({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-center bg-surface ${className}`}>
      <svg viewBox="0 0 200 150" className="w-[62%] max-w-[240px] text-[#d2d2d7]" aria-hidden>
        <defs>
          <pattern id="diamond" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#e8e8ed" />
            <rect width="4" height="4" fill="#dedee3" />
          </pattern>
        </defs>
        <g stroke="currentColor" strokeWidth="2" fill="url(#diamond)">
          <path d="M22 14h58c4 0 6 3 6 7v52c0 5-4 9-9 9H31c-7 0-12-5-12-12V18c0-2 1-4 3-4Z" />
          <path d="M178 14h-58c-4 0-6 3-6 7v52c0 5 4 9 9 9h46c7 0 12-5 12-12V18c0-2-1-4-3-4Z" />
          <path d="M20 96h160c3 0 5 2 5 5v26c0 6-5 11-11 11H26c-6 0-11-5-11-11v-26c0-3 2-5 5-5Z" />
        </g>
      </svg>
      {label ? <span className="mt-3 line-clamp-1 max-w-[85%] text-center text-[12px] font-medium tracking-wide text-muted">{label}</span> : null}
    </div>
  );
}
