"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateOnly, formatMoney } from "@/lib/format";

export type AdminUserItem = {
  id: string;
  username: string;
  phone: string;
  referral_code: string;
  balance: number;
  ai_credits: number;
  active_subs: number;
  direct_refs: number;
  status: string;
  created_at: string;
};

export function AdminUsersClient({ users, search }: { users: AdminUserItem[]; search: string }) {
  const router = useRouter();
  const [modalUser, setModalUser] = useState<AdminUserItem | null>(null);
  const [adjustType, setAdjustType] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!modalUser) return;
    setSaving(true);
    const resp = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "adjust",
        user_id: modalUser.id,
        adjust_type: adjustType,
        amount: Number(amount),
        reason,
      }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) {
      setModalUser(null);
      setAmount("");
      setReason("");
      router.refresh();
    }
  }

  async function setStatus(userId: string, status: "active" | "banned") {
    if (status === "banned" && !window.confirm("Ban this user?")) return;
    const resp = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", user_id: userId, status }),
    });
    const res = await resp.json();
    showToast(res.message || "Updated", res.ok ? "info" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <form method="GET" action="/admin/users" style={{ display: "flex", gap: 10, width: "100%", maxWidth: 400 }}>
          <input
            type="text"
            name="q"
            defaultValue={search}
            className="form-input"
            placeholder="Search by name, phone, or referral code..."
          />
          <button type="submit" className="btn-action btn-action-primary" style={{ padding: "10px 16px" }}>
            Search
          </button>
        </form>
        {search && (
          <Link href="/admin/users" className="btn-action btn-action-reject">
            Reset Filter
          </Link>
        )}
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Customer Accounts ({users.length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name / Mobile</th>
              <th>Balance</th>
              <th>Credits</th>
              <th>Active Tools</th>
              <th>Referrals</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>#{u.id.slice(0, 8)}</td>
                <td>
                  <strong>{u.username}</strong>
                  <div style={{ fontSize: 11, color: "var(--primary)", fontFamily: "monospace" }}>{u.phone}</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Ref: {u.referral_code}</div>
                </td>
                <td>
                  <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800 }}>
                    {formatMoney(u.balance)}
                  </div>
                </td>
                <td>
                  <span style={{ fontWeight: 700, color: "var(--primary)" }}>
                    {Number(u.ai_credits).toLocaleString("en-IN")}
                  </span>
                </td>
                <td>
                  <span className={`status-pill ${u.active_subs > 0 ? "status-active" : "status-pending"}`}>
                    {u.active_subs} Active
                  </span>
                </td>
                <td>
                  <span style={{ fontSize: 12 }}>{u.direct_refs} Friends</span>
                </td>
                <td>
                  <span className={`status-pill ${u.status === "active" ? "status-active" : "status-rejected"}`}>
                    ● {u.status}
                  </span>
                </td>
                <td>
                  <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDateOnly(u.created_at)}</span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setModalUser(u)}
                      className="btn-action btn-action-primary"
                      style={{ padding: "4px 8px" }}
                    >
                      Adjust ±
                    </button>
                    {u.status === "active" ? (
                      <button
                        type="button"
                        onClick={() => setStatus(u.id, "banned")}
                        className="btn-action btn-action-reject"
                        style={{ padding: "4px 8px" }}
                      >
                        Ban
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStatus(u.id, "active")}
                        className="btn-action btn-action-approve"
                        style={{ padding: "4px 8px" }}
                      >
                        Unban
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalUser && (
        <div
          style={{
            display: "flex",
            position: "fixed",
            inset: 0,
            background: "rgba(4,10,6,0.85)",
            backdropFilter: "blur(10px)",
            zIndex: 1000,
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-glow)", borderRadius: 16, maxWidth: 440, width: "100%", padding: 25 }}>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
              Adjust User Balance
            </h3>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 18 }}>
              User: {modalUser.username} (Current Balance: ₹{Number(modalUser.balance).toFixed(2)})
            </p>
            <form onSubmit={submitAdjust}>
              <div className="form-group">
                <label className="form-label">Operation</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as "credit" | "debit")}
                  className="form-input"
                >
                  <option value="credit">+ Add Funds (Credit)</option>
                  <option value="debit">- Deduct Funds (Debit)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="form-input"
                  step="1"
                  min="1"
                  placeholder="e.g. 500"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reason / Audit Remark</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="form-input"
                  placeholder="e.g. UPI Reconciliation or Promo Bonus"
                  required
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "10px 18px", flex: 1 }}>
                  {saving ? "Saving..." : "Save Adjustment"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalUser(null)}
                  className="btn-action btn-action-reject"
                  style={{ padding: "10px 14px" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
