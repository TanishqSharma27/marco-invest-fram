"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { SubscriptionRow } from "@/lib/types";

export type AdminSubItem = SubscriptionRow & {
  next_income_at: string | null;
  last_income_error: string | null;
};

export function AdminSubscriptionsClient({
  subscriptions,
  filter,
  nowTs,
}: {
  subscriptions: AdminSubItem[];
  filter: string;
  nowTs: number;
}) {
  const router = useRouter();

  async function act(action: "extend" | "cancel", id: string) {
    if (action === "cancel" && !window.confirm("Cancel this subscription?")) return;
    try {
      const resp = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid response." }));
      showToast(res.message || "Done", resp.ok && res.ok ? "success" : "error");
      if (resp.ok && res.ok) router.refresh();
    } catch {
      showToast("Network error.", "error");
    }
  }

  return (
    <>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <Link href="/admin/subscriptions?filter=all" className={`cat-tab ${filter === "all" ? "active" : ""}`}>
          All
        </Link>
        <Link href="/admin/subscriptions?filter=active" className={`cat-tab ${filter === "active" ? "active" : ""}`}>
          Active
        </Link>
        <Link href="/admin/subscriptions?filter=expired" className={`cat-tab ${filter === "expired" ? "active" : ""}`}>
          Expired
        </Link>
        <Link href="/admin/subscriptions?filter=cancelled" className={`cat-tab ${filter === "cancelled" ? "active" : ""}`}>
          Cancelled
        </Link>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Customer AI Subscriptions ({subscriptions.length})</div>
        </div>
        {subscriptions.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No subscriptions found under this filter.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Sub Code &amp; Plan</th>
                <th>Customer</th>
                <th>Purchased</th>
                <th>Daily / Limit</th>
                <th>Credited / Remaining</th>
                <th>Next Income Due</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => {
                const isActive = s.status === "active" && new Date(s.expires_at).getTime() > nowTs;
                const remaining = Math.max(0, Number(s.total_income ?? 0) - Number(s.income_collected ?? 0));
                return (
                  <tr key={s.id}>
                    <td>
                      <span style={{ fontFamily: "monospace", color: "var(--primary)", fontWeight: 700, fontSize: 11.5 }}>
                        {s.subscription_code}
                      </span>
                      <div style={{ fontWeight: 700 }}>{s.product_name}</div>
                      <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Paid: {formatMoney(s.price_paid)}</div>
                    </td>
                    <td>
                      <Link href={`/admin/users/${s.user_id}`} style={{ fontWeight: 700, color: "var(--primary)" }}>
                        {s.username || s.user_id.slice(0, 8)}
                      </Link>
                    </td>
                    <td>
                      <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                        {formatDateTime(s.starts_at)}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: "var(--primary)" }}>{formatMoney(s.daily_income)}</strong>
                      <div style={{ fontSize: 10, color: "var(--text-muted)" }}>
                        Limit: {formatMoney(s.total_income)}
                      </div>
                    </td>
                    <td>
                      <strong>{formatMoney(s.income_collected)}</strong>
                      <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>
                        Rem: {formatMoney(remaining)} ({s.days_credited}d)
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: 11.5, fontWeight: 600 }}>
                        {s.next_income_at ? formatDateTime(s.next_income_at) : "—"}
                      </span>
                      {s.last_income_error && (
                        <div style={{ fontSize: 10, color: "var(--error)", maxWidth: 160 }}>{s.last_income_error}</div>
                      )}
                    </td>
                    <td>
                      <span className={`status-pill ${s.status === "active" ? "status-active" : "status-rejected"}`}>
                        ● {s.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Link href={`/admin/users/${s.user_id}`} className="btn-action btn-action-primary" style={{ padding: "4px 8px" }}>
                          Ledger
                        </Link>
                        {isActive && (
                          <button type="button" onClick={() => act("cancel", s.id)} className="btn-action btn-action-reject" style={{ padding: "4px 8px" }}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
