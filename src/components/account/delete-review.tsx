"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteMyReview } from "@/app/actions/account";

export function DeleteReviewButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("Değerlendirmeniz silinsin mi?") && start(async () => { await deleteMyReview(id); router.refresh(); })}
      className="mt-3 h-9 rounded-full px-4 text-[13.5px] text-sale hover:bg-sale/5"
    >
      {pending ? "Siliniyor…" : "Sil"}
    </button>
  );
}
