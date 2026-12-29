"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";

export function MarkAllReadButton() {
  const router = useRouter();
  async function markAll() {
    const resp = await fetch("/api/notifications/mark-read", { method: "POST" });
    const res = await resp.json();
    if (res.ok) {
      showToast("All notifications marked as read.", "success");
      router.refresh();
    }
  }
  return (
    <button
      type="button"
      onClick={markAll}
      className="top__share"
      title="Mark all as read"
      aria-label="Mark all read"
    >
      <Icon name="check-circle" size={19} />
    </button>
  );
}
