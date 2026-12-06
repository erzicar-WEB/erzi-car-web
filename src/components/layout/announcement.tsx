import Link from "next/link";
import { AnnouncementText } from "@/components/shop/campaign-ui";
import { getSettings } from "@/lib/data";

export async function AnnouncementBar() {
  const { announcement } = await getSettings();
  if (!announcement?.enabled) return null;
  const inner = <AnnouncementText fallback={announcement.text ?? ""} />;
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
