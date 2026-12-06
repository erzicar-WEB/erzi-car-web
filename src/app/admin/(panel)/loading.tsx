export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Yükleniyor">
      <div className="skeleton mb-8 h-9 w-56" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 !rounded-[var(--radius-card)]" />)}
      </div>
      <div className="skeleton mt-6 h-72 !rounded-[var(--radius-card)]" />
    </div>
  );
}
