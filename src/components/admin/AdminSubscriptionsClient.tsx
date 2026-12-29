"use client";

import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateOnly, formatMoney } from "@/lib/format";
import type { SubscriptionRow } from "@/lib/types";

export function AdminSubscriptionsClient({
  subscriptions,
  nowTs,
}: {
  subscriptions: SubscriptionRow[];
  nowTs: number;
}) {
  const router = useRouter();

  async function act(action: "extend" | "cancel", id: string) {
    if (action === "cancel" && !window.confirm("Cancel this subscription?")) return;
    const resp = await fetch("/api/admin/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id }),
    });
    const res = await resp.json();
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <div className="data-table-wrap">
      <div className="table-header">
        <div className="table-title">Customer AI Subscriptions ({subscriptions.length})</div>
      </div>
      {subscriptions.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
          No subscriptions found across the platform.
        </div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Sub Code</th>
              <th>Customer</th>
              <th>AI Module</th>
              <th>Price Paid</th>
              <th>Starts At</th>
              <th>Expires At</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((s) => {
              const isActive = s.status === "active" && new Date(s.expires_at).getTime() > nowTs;
              return (
                <tr key={s.id}>
                  <td><span style={{ fontFamily: "monospace", color: "var(--primary)", fontWeight: 700 }}>{s.subscription_code}</span></td>
                  <td>
                    <strong>{s.username}</strong>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{s.phone}</div>
                  </td>
                  <td>
                    <strong>{s.product_name}</strong>
                    <div style={{ fontSize: 10, color: "var(--primary)" }}>{s.product_code}</div>
                  </td>
                  <td>{formatMoney(s.price_paid)}</td>
                  <td><span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{formatDateOnly(s.starts_at)}</span></td>
                  <td><span style={{ fontSize: 12, fontWeight: 700 }}>{formatDateOnly(s.expires_at)}</span></td>
                  <td>
                    <span className={`status-pill ${isActive ? "status-active" : "status-rejected"}`}>
                      ● {isActive ? "Active" : s.status === "cancelled" ? "Cancelled" : "Expired"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => act("extend", s.id)} className="btn-action btn-action-approve" style={{ padding: "4px 8px" }}>
                        +30 Days
                      </button>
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
  );
}
