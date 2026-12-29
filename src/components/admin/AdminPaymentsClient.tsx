"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { PaymentRow } from "@/lib/types";

export function AdminPaymentsClient({
  payments,
  filter,
  pendingCount,
}: {
  payments: PaymentRow[];
  filter: string;
  pendingCount: number;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function approve(id: string, amount: number) {
    if (!window.confirm(`Approve payment of ${formatMoney(amount)}?`)) return;
    setBusyId(id);
    const resp = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve", id }),
    });
    const res = await resp.json();
    setBusyId(null);
    showToast(res.message || (res.ok ? "Approved!" : "Failed"), res.ok ? "success" : "error");
    if (res.ok) router.refresh();
  }

  async function reject(id: string) {
    const remark = window.prompt(
      "Enter rejection reason (visible to user):",
      "UTR reference not found in bank account"
    );
    if (!remark) return;
    setBusyId(id);
    const resp = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject", id, remark }),
    });
    const res = await resp.json();
    setBusyId(null);
    showToast(res.message || "Rejected", res.ok ? "info" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <Link href="/admin/payments?filter=all" className={`cat-tab ${filter === "all" ? "active" : ""}`}>
          All Payments
        </Link>
        <Link href="/admin/payments?filter=pending" className={`cat-tab ${filter === "pending" ? "active" : ""}`}>
          Pending ({pendingCount})
        </Link>
        <Link href="/admin/payments?filter=approved" className={`cat-tab ${filter === "approved" ? "active" : ""}`}>
          Approved
        </Link>
        <Link href="/admin/payments?filter=rejected" className={`cat-tab ${filter === "rejected" ? "active" : ""}`}>
          Rejected
        </Link>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Manual UPI Payment Records ({payments.length})</div>
        </div>
        {payments.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No payment records found under this filter.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Ref</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>UTR Number</th>
                <th>Target</th>
                <th>Status</th>
                <th>Submitted At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => {
                const pill =
                  pay.verification_status === "approved"
                    ? "status-approved"
                    : pay.verification_status === "rejected"
                    ? "status-rejected"
                    : "status-pending";
                return (
                  <tr key={pay.id}>
                    <td>
                      <strong style={{ color: "var(--primary)" }}>{pay.order_number}</strong>
                      <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{pay.payment_number}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{pay.username}</div>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{pay.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800 }}>
                        {formatMoney(pay.amount)}
                      </div>
                    </td>
                    <td>
                      <span style={{ background: "var(--bg-secondary)", padding: "4px 8px", borderRadius: 6, fontFamily: "monospace", fontWeight: 700, color: "var(--primary)", border: "1px solid var(--border-glow)" }}>
                        {pay.utr_number}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill status-active">{pay.item_type}</span>
                    </td>
                    <td>
                      <span className={`status-pill ${pill}`}>● {pay.verification_status}</span>
                      {pay.admin_note && (
                        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2, maxWidth: 160 }}>
                          {pay.admin_note}
                        </div>
                      )}
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {formatDateTime(pay.created_at)}
                      </span>
                    </td>
                    <td>
                      {pay.verification_status === "pending" ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            disabled={busyId === pay.id}
                            onClick={() => approve(pay.id, pay.amount)}
                            className="btn-action btn-action-approve"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === pay.id}
                            onClick={() => reject(pay.id)}
                            className="btn-action btn-action-reject"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Locked</span>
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
