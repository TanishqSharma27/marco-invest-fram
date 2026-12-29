"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { BankDetailsRow } from "@/lib/types";

export function BankDetailsClient({
  username,
  initialBank,
}: {
  username: string;
  initialBank: BankDetailsRow | null;
}) {
  const [holderName, setHolderName] = useState(initialBank?.holder_name || username);
  const [bankName, setBankName] = useState(initialBank?.bank_name || "");
  const [accountNumber, setAccountNumber] = useState(initialBank?.account_number || "");
  const [ifscCode, setIfscCode] = useState(initialBank?.ifsc_code || "");
  const [upiId, setUpiId] = useState(initialBank?.upi_id || "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const resp = await fetch("/api/bank-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holder_name: holderName,
          bank_name: bankName,
          account_number: accountNumber,
          ifsc_code: ifscCode,
          upi_id: upiId,
        }),
      });
      const res = await resp.json();
      setLoading(false);
      if (!res.ok) {
        setError(res.message || "Failed to save details.");
        return;
      }
      setSuccess(res.message || "Bank & UPI payout details saved successfully!");
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <>
      <div className="hero" style={{ paddingBottom: 24 }}>
        <div className="top">
          <Link href="/profile" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Bank &amp; UPI Setup</span>
          <Link href="/withdraw" className="top__share" aria-label="Withdraw">
            <Icon name="arrow-up-circle" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.84)", fontWeight: 600 }}>
            Bind Payout Account for Fast Transfers
          </div>
        </div>
      </div>

      <div className="content" style={{ paddingTop: 14, paddingBottom: 36 }}>
        {success && (
          <div style={{ background: "rgba(43,251,118,0.15)", border: "1px solid var(--primary)", color: "var(--primary)", padding: "12px 14px", borderRadius: 14, fontSize: 13, marginBottom: 14 }}>
            ✓ {success}
          </div>
        )}
        {error && (
          <div style={{ background: "rgba(239,68,68,0.15)", border: "1px solid var(--error)", color: "var(--error)", padding: "12px 14px", borderRadius: 14, fontSize: 13, marginBottom: 14 }}>
            ✕ {error}
          </div>
        )}

        <div className="ai-card" style={{ marginTop: 0, borderColor: "var(--border-glow)" }}>
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            Payout Account Details
          </h3>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 18 }}>
            Used for settling your eligible referral commissions and wallet withdrawals.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Account Holder Name *</label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="form-input"
                placeholder="Name as per bank records"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bank Name *</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="form-input"
                placeholder="e.g. State Bank of India, HDFC, ICICI"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bank Account Number *</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="form-input"
                placeholder="Enter bank account number"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bank IFSC Code *</label>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                className="form-input"
                placeholder="e.g. SBIN0004921"
                maxLength={11}
                required
                style={{ textTransform: "uppercase" }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">UPI ID (Optional for UPI Payouts)</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="form-input"
                placeholder="e.g. yourname@paytm"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary-block" style={{ marginTop: 14 }}>
              {loading ? "Saving..." : "Save Bank Details"} <Icon name="check" size={16} />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
