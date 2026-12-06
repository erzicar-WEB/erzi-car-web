export function AccountSkeleton() {
  return (
    <div aria-hidden>
      <div className="skeleton h-9 w-48" />
      <div className="skeleton mt-6 h-40 w-full" />
      <div className="skeleton mt-4 h-40 w-full" />
    </div>
  );
}
