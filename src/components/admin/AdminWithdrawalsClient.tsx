"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { WithdrawalRow } from "@/lib/types";

export function AdminWithdrawalsClient({
  withdrawals,
  filter,
  pendingCount,
}: {
  withdrawals: WithdrawalRow[];
  filter: string;
  pendingCount: number;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function callAction(payload: Record<string, unknown>) {
    setBusyId(String(payload.id));
    const resp = await fetch("/api/admin/withdrawals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const res = await resp.json();
    setBusyId(null);
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <Link href="/admin/withdrawals?filter=all" className={`cat-tab ${filter === "all" ? "active" : ""}`}>
          All Requests
        </Link>
        <Link href="/admin/withdrawals?filter=pending" className={`cat-tab ${filter === "pending" ? "active" : ""}`}>
          Pending ({pendingCount})
        </Link>
        <Link href="/admin/withdrawals?filter=processed" className={`cat-tab ${filter === "processed" ? "active" : ""}`}>
          Processed / Paid
        </Link>
        <Link href="/admin/withdrawals?filter=rejected" className={`cat-tab ${filter === "rejected" ? "active" : ""}`}>
          Rejected &amp; Refunded
        </Link>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Customer Payout Requests ({withdrawals.length})</div>
        </div>
        {withdrawals.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No withdrawal requests under this filter.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ref ID</th>
                <th>Customer</th>
                <th>Requested</th>
                <th>Net Payout</th>
                <th>Destination Details</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {withdrawals.map((w) => {
                const pill =
                  w.status === "approved" || w.status === "processed"
                    ? "status-approved"
                    : w.status === "rejected"
                    ? "status-rejected"
                    : "status-pending";
                const canAct = ["pending", "under_review", "approved"].includes(w.status);
                return (
                  <tr key={w.id}>
                    <td><strong style={{ color: "var(--primary)" }}>{w.withdrawal_number}</strong></td>
                    <td><div style={{ fontWeight: 700 }}>{w.username}</div></td>
                    <td>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 14, fontWeight: 700 }}>
                        {formatMoney(w.amount)}
                      </div>
                      <div style={{ fontSize: 10, color: "var(--warning)" }}>Fee: {formatMoney(w.fee_amount)}</div>
                    </td>
                    <td>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 800, color: "var(--success)" }}>
                        {formatMoney(w.net_amount)}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, fontSize: 12, color: "var(--primary)" }}>
                        {w.payout_method.toUpperCase()}: {w.payout_destination_ref || "-"}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${pill}`}>● {w.status.replace(/_/g, " ")}</span>
                      {w.admin_remarks && (
                        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>{w.admin_remarks}</div>
                      )}
                    </td>
                    <td><span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{formatDateTime(w.created_at)}</span></td>
                    <td>
                      {canAct ? (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {w.status === "pending" && (
                            <button type="button" disabled={busyId === w.id} onClick={() => callAction({ action: "review", id: w.id })} className="btn-action btn-action-primary">
                              Review
                            </button>
                          )}
                          {(w.status === "pending" || w.status === "under_review") && (
                            <button type="button" disabled={busyId === w.id} onClick={() => callAction({ action: "approve", id: w.id })} className="btn-action btn-action-approve">
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === w.id}
                            onClick={() => {
                              const ref = window.prompt(
                                `Enter Bank / UPI Transfer Reference for ${formatMoney(w.net_amount)}:`,
                                `UTR-${Math.floor(100000000000 + Math.random() * 900000000000)}`
                              );
                              if (ref) callAction({ action: "process", id: w.id, payout_ref: ref });
                            }}
                            className="btn-action btn-action-approve"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="button"
                            disabled={busyId === w.id}
                            onClick={() => {
                              const reason = window.prompt(
                                "Enter rejection reason (Amount will be automatically refunded to user wallet):",
                                "Bank account details invalid / IFSC mismatch"
                              );
                              if (reason) callAction({ action: "reject", id: w.id, reason });
                            }}
                            className="btn-action btn-action-reject"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Completed</span>
                      )}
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
