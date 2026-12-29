"use client";

import { useState } from "react";
import { showToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";

export function AdminReferralsClient({
  l1,
  l2,
  l3,
  topReferrers,
}: {
  l1: string;
  l2: string;
  l3: string;
  topReferrers: Array<{
    id: string;
    username: string;
    phone: string;
    referral_code: string;
    total_earnings: number;
    invite_count: number;
  }>;
}) {
  const [rate1, setRate1] = useState(l1);
  const [rate2, setRate2] = useState(l2);
  const [rate3, setRate3] = useState(l3);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const resp = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: "referral",
        settings: {
          referral_l1_pct: rate1,
          referral_l2_pct: rate2,
          referral_l3_pct: rate3,
        },
      }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Saved", res.ok ? "success" : "error");
  }

  return (
    <>
      <div className="data-table-wrap" style={{ padding: 24, marginBottom: 25, maxWidth: 700 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
          3-Tier Commission Percentages
        </h3>
        <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 18 }}>
          Commissions are credited automatically to the referrer&apos;s wallet whenever their team member purchases an eligible plan.
        </p>
        <form onSubmit={save}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 18 }}>
            <div>
              <label className="form-label" style={{ color: "var(--primary)" }}>Level 1 Direct (%)</label>
              <input type="number" value={rate1} onChange={(e) => setRate1(e.target.value)} className="form-input" min={0} max={100} step="0.5" required />
            </div>
            <div>
              <label className="form-label">Level 2 (%)</label>
              <input type="number" value={rate2} onChange={(e) => setRate2(e.target.value)} className="form-input" min={0} max={100} step="0.5" required />
            </div>
            <div>
              <label className="form-label" style={{ color: "var(--warning)" }}>Level 3 (%)</label>
              <input type="number" value={rate3} onChange={(e) => setRate3(e.target.value)} className="form-input" min={0} max={100} step="0.5" required />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "10px 20px" }}>
            {saving ? "Saving..." : "Save Commission Hierarchy"}
          </button>
        </form>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Top Referral Champions</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Referral Code</th>
              <th>Direct Invites</th>
              <th>Total Earned Commissions</th>
            </tr>
          </thead>
          <tbody>
            {topReferrers.map((top) => (
              <tr key={top.id}>
                <td>
                  <strong>{top.username}</strong>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{top.phone}</div>
                </td>
                <td><span style={{ fontFamily: "monospace", color: "var(--primary)", fontWeight: 700 }}>{top.referral_code}</span></td>
                <td><strong>{top.invite_count} Friends</strong></td>
                <td><strong style={{ color: "var(--success)", fontFamily: "var(--font-heading), sans-serif", fontSize: 15 }}>{formatMoney(top.total_earnings)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
