"use client";

import { useState } from "react";
import { QrCode } from "@/components/QrCode";
import { showToast } from "@/components/Toast";

export function AdminUpiSettingsClient({
  initialUpiId,
  initialMerchant,
  initialMinRecharge,
}: {
  initialUpiId: string;
  initialMerchant: string;
  initialMinRecharge: string;
}) {
  const [upiId, setUpiId] = useState(initialUpiId);
  const [merchantName, setMerchantName] = useState(initialMerchant);
  const [minRecharge, setMinRecharge] = useState(initialMinRecharge);
  const [saving, setSaving] = useState(false);

  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&cu=INR`;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const resp = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: "payment",
        settings: {
          upi_id: upiId,
          upi_merchant_name: merchantName,
          min_recharge: minRecharge,
        },
      }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Saved", res.ok ? "success" : "error");
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="data-table-wrap" style={{ padding: 26 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
          Configure Manual UPI QR
        </h3>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 24 }}>
          This UPI ID and dynamic QR will be presented to all customers on the Recharge page.
        </p>
        <form onSubmit={save}>
          <div className="form-group">
            <label className="form-label">Primary Receiver UPI ID (VPA) *</label>
            <input type="text" value={upiId} onChange={(e) => setUpiId(e.target.value)} className="form-input" required />
            <small style={{ color: "var(--text-muted)", fontSize: 11, display: "block", marginTop: 4 }}>
              Payments made by customers to this VPA will appear in your bank/UPI app.
            </small>
          </div>
          <div className="form-group">
            <label className="form-label">Merchant / Display Name *</label>
            <input type="text" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} className="form-input" required />
          </div>
          <div className="form-group">
            <label className="form-label">Minimum Recharge Amount (INR) *</label>
            <input type="number" value={minRecharge} onChange={(e) => setMinRecharge(e.target.value)} className="form-input" min={10} required />
          </div>
          <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "12px 24px", fontSize: 14 }}>
            {saving ? "Saving..." : "Save Payment Settings"}
          </button>
        </form>
      </div>

      <div className="data-table-wrap" style={{ padding: 26, textAlign: "center" }}>
        <h4 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
          Live Client-Side QR Preview
        </h4>
        <div className="qr-container">
          <QrCode value={upiUri} size={170} />
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}>{upiId}</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>Merchant: {merchantName}</div>
      </div>
    </div>
  );
}
