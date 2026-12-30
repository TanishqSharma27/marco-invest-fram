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
  fromDate,
  toDate,
  pendingCount,
  totals,
}: {
  payments: PaymentRow[];
  filter: string;
  fromDate: string;
  toDate: string;
  pendingCount: number;
  totals: { approved: number; pending: number; rejected: number };
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [proofModal, setProofModal] = useState<{ pay: PaymentRow; url: string } | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);

  async function viewProof(pay: PaymentRow) {
    setLoadingProofId(pay.id);
    try {
      const resp = await fetch(`/api/admin/payments/proof?id=${encodeURIComponent(pay.id)}`);
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      if (!resp.ok || !res.ok || !res.signedUrl) {
        showToast(res.message || "Could not load screenshot.", "error");
        return;
      }
      setProofModal({ pay, url: res.signedUrl });
    } catch {
      showToast("Network error while loading screenshot.", "error");
    } finally {
      setLoadingProofId(null);
    }
  }

  async function approve(id: string, amount: number) {
    if (!window.confirm(`Confirm funds were actually received in bank/UPI and approve ${formatMoney(amount)}?`)) {
      return;
    }
    setBusyId(id);
    try {
      const resp = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", id }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      showToast(res.message || (res.ok ? "Approved!" : "Failed"), resp.ok && res.ok ? "success" : "error");
      if (resp.ok && res.ok) {
        setProofModal(null);
        router.refresh();
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    const remark = window.prompt(
      "Enter rejection reason (visible to user):",
      "Payment could not be verified in bank account"
    );
    if (!remark) return;
    setBusyId(id);
    try {
      const resp = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", id, remark }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      showToast(res.message || "Rejected", resp.ok && res.ok ? "info" : "error");
      if (resp.ok && res.ok) {
        setProofModal(null);
        router.refresh();
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const querySuffix = `${fromDate ? `&from=${encodeURIComponent(fromDate)}` : ""}${toDate ? `&to=${encodeURIComponent(toDate)}` : ""}`;

  return (
    <>
      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Approved Deposits</span>
            <div className="stat-val" style={{ color: "var(--primary)" }}>{formatMoney(totals.approved)}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Pending Deposits</span>
            <div className="stat-val" style={{ color: "var(--warning)" }}>{formatMoney(totals.pending)}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Rejected Deposits</span>
            <div className="stat-val" style={{ color: "var(--error)" }}>{formatMoney(totals.rejected)}</div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href={`/admin/payments?filter=all${querySuffix}`} className={`cat-tab ${filter === "all" ? "active" : ""}`}>
            All Payments
          </Link>
          <Link href={`/admin/payments?filter=pending${querySuffix}`} className={`cat-tab ${filter === "pending" ? "active" : ""}`}>
            Pending ({pendingCount})
          </Link>
          <Link href={`/admin/payments?filter=approved${querySuffix}`} className={`cat-tab ${filter === "approved" ? "active" : ""}`}>
            Approved
          </Link>
          <Link href={`/admin/payments?filter=rejected${querySuffix}`} className={`cat-tab ${filter === "rejected" ? "active" : ""}`}>
            Rejected
          </Link>
        </div>

        <form method="GET" action="/admin/payments" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="hidden" name="filter" value={filter} />
          <input type="date" name="from" defaultValue={fromDate} className="form-input" style={{ width: 150, padding: "8px 10px" }} />
          <input type="date" name="to" defaultValue={toDate} className="form-input" style={{ width: 150, padding: "8px 10px" }} />
          <button type="submit" className="btn-action btn-action-primary" style={{ padding: "8px 14px" }}>
            Filter Dates
          </button>
          {(fromDate || toDate) && (
            <Link href={`/admin/payments?filter=${filter}`} className="btn-action btn-action-reject" style={{ padding: "8px 12px" }}>
              Clear
            </Link>
          )}
        </form>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Manual UPI Deposit Records ({payments.length})</div>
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
                <th>Proof / UTR</th>
                <th>Status &amp; Decision</th>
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
                      <Link href={`/admin/users/${pay.user_id}`} style={{ fontWeight: 700, color: "var(--primary)" }}>
                        {pay.username || pay.user_id.slice(0, 8)}
                      </Link>
                      <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{pay.item_type}</div>
                    </td>
                    <td>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800 }}>
                        {formatMoney(pay.amount)}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
                        {pay.receipt_image && (
                          <button
                            type="button"
                            onClick={() => viewProof(pay)}
                            disabled={loadingProofId === pay.id}
                            className="btn-action btn-action-primary"
                            style={{ padding: "4px 10px", fontSize: 11 }}
                          >
                            {loadingProofId === pay.id ? "Loading..." : "View Screenshot"}
                          </button>
                        )}
                        {pay.utr_number && (
                          <span style={{ background: "var(--bg-secondary)", padding: "3px 7px", borderRadius: 6, fontFamily: "monospace", fontSize: 11, color: "var(--primary)", border: "1px solid var(--border-glow)" }}>
                            UTR: {pay.utr_number}
                          </span>
                        )}
                        {!pay.receipt_image && !pay.utr_number && (
                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>—</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${pill}`}>● {pay.verification_status}</span>
                      {pay.admin_note && (
                        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 3, maxWidth: 190 }}>
                          {pay.admin_note}
                        </div>
                      )}
                      {pay.verified_at && (
                        <div style={{ fontSize: 10, color: "var(--text-secondary)", marginTop: 2 }}>
                          Decided: {formatDateTime(pay.verified_at)}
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
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Finalized</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {proofModal && (
        <div
          onClick={() => setProofModal(null)}
          style={{
            display: "flex",
            position: "fixed",
            inset: 0,
            background: "rgba(4,10,6,0.88)",
            backdropFilter: "blur(8px)",
            zIndex: 1000,
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-glow)",
              borderRadius: 16,
              maxWidth: 560,
              width: "100%",
              padding: 20,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 17, fontWeight: 700 }}>
                  Payment Proof — {proofModal.pay.payment_number}
                </h3>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {proofModal.pay.username} • {formatMoney(proofModal.pay.amount)} • Signed URL expires in 2 min
                </div>
              </div>
              <button type="button" onClick={() => setProofModal(null)} className="btn-action btn-action-reject">
                Close
              </button>
            </div>
            <div style={{ background: "#040A06", borderRadius: 12, padding: 10, textAlign: "center", marginBottom: 14 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proofModal.url}
                alt={`Payment proof ${proofModal.pay.payment_number}`}
                style={{ maxHeight: "60vh", maxWidth: "100%", margin: "0 auto", objectFit: "contain", borderRadius: 8 }}
              />
            </div>
            {proofModal.pay.verification_status === "pending" && (
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  disabled={busyId === proofModal.pay.id}
                  onClick={() => reject(proofModal.pay.id)}
                  className="btn-action btn-action-reject"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === proofModal.pay.id}
                  onClick={() => approve(proofModal.pay.id, proofModal.pay.amount)}
                  className="btn-action btn-action-approve"
                >
                  Verify &amp; Approve
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
