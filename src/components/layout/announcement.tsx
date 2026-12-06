import Link from "next/link";
import { getSettings } from "@/lib/data";

export async function AnnouncementBar() {
  const { announcement } = await getSettings();
  if (!announcement?.enabled || !announcement.text) return null;
  const inner = <span className="line-clamp-1">{announcement.text}</span>;
  return (
    <div className="bg-ink text-center text-[12.5px] font-medium text-white/90 sm:text-[13px]">
      <div className="container-x flex h-9 items-center justify-center">
        {announcement.url ? (
          <Link href={announcement.url} className="hover:text-white">
            {inner}
          </Link>
        ) : (
          inner
        )}
      </div>
    </div>
  );
}
