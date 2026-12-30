"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";

export function AdminDailyIncomeRetryButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function runRetry() {
    if (!window.confirm("Safely process all currently due daily income cycles now? Duplicate credits are blocked automatically.")) {
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch("/api/admin/daily-income/retry", { method: "POST" });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      if (!resp.ok || !res.ok) {
        showToast(res.message || "Retry failed.", "error");
      } else {
        const d = res.data as { credits_succeeded?: number; credits_failed?: number } | undefined;
        showToast(
          `Processed! Succeeded: ${d?.credits_succeeded ?? 0}, Failed: ${d?.credits_failed ?? 0}`,
          (d?.credits_failed ?? 0) > 0 ? "info" : "success"
        );
        router.refresh();
      }
    } catch {
      showToast("Network error while retrying daily income.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={runRetry}
      disabled={loading}
      className="btn-action btn-action-primary"
      style={{ padding: "9px 16px" }}
    >
      {loading ? "Processing..." : "Safe Retry Due Income"}
    </button>
  );
}
