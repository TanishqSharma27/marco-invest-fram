"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { BankDetailsRow, WithdrawalRow } from "@/lib/types";

export function WithdrawClient({
  username,
  balance,
  totalWithdrawn,
  minWithdrawal,
  feePct,
  bank,
  withdrawals,
}: {
  username: string;
  balance: number;
  totalWithdrawn: number;
  minWithdrawal: number;
  feePct: number;
  bank: BankDetailsRow | null;
  withdrawals: WithdrawalRow[];
}) {
  const router = useRouter();
  const hasBank = Boolean(bank && (bank.account_number || bank.upi_id));

  const [amount, setAmount] = useState("");
  const [payoutType, setPayoutType] = useState<"bank" | "upi">("bank");
  const [holderName, setHolderName] = useState(bank?.holder_name || username);
  const [bankName, setBankName] = useState(bank?.bank_name || "");
  const [ifscCode, setIfscCode] = useState(bank?.ifsc_code || "");
  const [accountNumber, setAccountNumber] = useState(bank?.account_number || "");
  const [upiId, setUpiId] = useState(bank?.upi_id || "");
  const [activePct, setActivePct] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const numericAmount = Number(amount) || 0;
  const feeAmount = Math.round(numericAmount * (feePct / 100) * 100) / 100;
  const netAmount = Math.max(0, numericAmount - feeAmount);

  function openConfirm() {
    setError("");
    if (numericAmount < minWithdrawal) {
      showToast(`Minimum withdrawal is ₹${minWithdrawal}`, "error");
      return;
    }
    if (numericAmount > balance) {
      showToast("Insufficient wallet balance", "error");
      return;
    }
    if (payoutType === "upi") {
      if (!upiId.trim() || !upiId.includes("@")) {
        showToast("Enter a valid UPI ID", "error");
        return;
      }
    } else if (!accountNumber.trim() || !ifscCode.trim()) {
      showToast("Enter complete Bank Account & IFSC", "error");
      return;
    }
    setSheetOpen(true);
  }

  async function submitFinal() {
    setSubmitting(true);
    setError("");
    try {
      const resp = await fetch("/api/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          payout_type: payoutType,
          holder_name: holderName,
          bank_name: bankName,
          ifsc_code: ifscCode,
          account_number: accountNumber,
          upi_id: upiId,
        }),
      });
      const res = await resp.json();
      setSubmitting(false);
      setSheetOpen(false);
      if (!res.ok) {
        setError(res.message || "Withdrawal failed.");
        return;
      }
      showToast(res.message || "Withdrawal submitted!", "success");
      setAmount("");
      router.refresh();
    } catch {
      setSubmitting(false);
      setSheetOpen(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <>
      <div className="hero">
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Withdraw Funds</span>
          <Link href="/bank-details" className="top__share" aria-label="Bank Settings">
            <Icon name="credit-card" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Eligible Balance
          </div>
          <div className="hero__v">{formatMoney(balance)}</div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              marginTop: 8,
              padding: "4px 12px",
              borderRadius: 999,
              background: "rgba(6,13,9,0.45)",
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            <span>Total Withdrawn:</span>
            <strong style={{ color: "var(--primary)" }}>{formatMoney(totalWithdrawn)}</strong>
          </div>
        </div>
      </div>

      <div className="seg">
        <Link href="/recharge">
          <Icon name="plus-circle" size={18} />
          <span>Recharge</span>
        </Link>
        <Link href="/withdraw" className="on">
          <Icon name="arrow-up-circle" size={18} />
          <span>Withdraw</span>
        </Link>
      </div>

      <div className="content" style={{ paddingBottom: 36 }}>
        {error && (
          <div
            style={{
              marginTop: 14,
              background: "rgba(239,68,68,0.15)",
              border: "1px solid var(--error)",
              color: "var(--error)",
              padding: "13px 15px",
              borderRadius: 16,
              fontSize: 13,
            }}
          >
            ✕ {error}
          </div>
        )}

        <div
          className="ai-card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            borderColor: hasBank ? "var(--border-glow)" : "rgba(245,158,11,0.4)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                background: "var(--primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--primary-ink)",
                flexShrink: 0,
              }}
            >
              <Icon name="credit-card" size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              {hasBank ? (
                <>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff" }}>
                    {bank?.bank_name || "Saved UPI Account"}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "var(--primary)",
                      fontFamily: "monospace",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {bank?.account_number || bank?.upi_id}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--warning)" }}>
                    No Bank Account Saved
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                    Bind your bank/UPI for faster payouts
                  </div>
                </>
              )}
            </div>
          </div>
          <Link href="/bank-details" className="btn-copy">
            {hasBank ? "Edit" : "Bind Now"}
          </Link>
        </div>

        <div className="ai-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Request Payout
            </span>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              Min: {formatMoney(minWithdrawal)} • Fee: {feePct}%
            </span>
          </div>

          <div className="form-group">
            <div style={{ position: "relative" }}>
              <span
                style={{
                  position: "absolute",
                  left: 16,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontFamily: "var(--font-heading), sans-serif",
                  fontSize: 22,
                  fontWeight: 800,
                  color: "var(--primary)",
                }}
              >
                ₹
              </span>
              <input
                type="number"
                className="form-input"
                style={{
                  paddingLeft: 38,
                  fontSize: 22,
                  fontWeight: 800,
                  fontFamily: "var(--font-heading), sans-serif",
                  height: 54,
                }}
                placeholder={String(minWithdrawal)}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setActivePct(null);
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 14 }}>
            {[
              { pct: 0.25, label: "25%" },
              { pct: 0.5, label: "50%" },
              { pct: 0.75, label: "75%" },
              { pct: 1, label: "Max" },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                className={`amount-chip ${activePct === item.pct ? "active" : ""}`}
                style={{ padding: "9px 4px", fontSize: 12.5 }}
                onClick={() => {
                  setActivePct(item.pct);
                  const target = Math.floor(balance * item.pct);
                  setAmount(target > 0 ? String(target) : "");
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: 14,
              padding: "12px 14px",
              marginBottom: 16,
              fontSize: 12.5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ color: "var(--text-secondary)" }}>Processing Fee ({feePct}%):</span>
              <span style={{ color: "var(--warning)", fontWeight: 700 }}>₹{feeAmount.toFixed(2)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 800,
                borderTop: "1px dashed var(--line-soft)",
                paddingTop: 6,
              }}
            >
              <span style={{ color: "#fff" }}>Net Payout You Receive:</span>
              <span style={{ color: "var(--success)", fontFamily: "var(--font-heading), sans-serif", fontSize: 15 }}>
                ₹{netAmount.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Payout Channel</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label
                style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  padding: "11px 12px",
                  borderRadius: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  checked={payoutType === "bank"}
                  onChange={() => setPayoutType("bank")}
                  style={{ accentColor: "var(--primary)" }}
                />
                <span>Bank Transfer</span>
              </label>
              <label
                style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  padding: "11px 12px",
                  borderRadius: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  checked={payoutType === "upi"}
                  onChange={() => setPayoutType("upi")}
                  style={{ accentColor: "var(--primary)" }}
                />
                <span>UPI Direct</span>
              </label>
            </div>
          </div>

          {payoutType === "bank" ? (
            <div>
              <div className="form-group">
                <label className="form-label">Account Holder Name</label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="form-input"
                  placeholder="Full name as per bank"
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="form-input"
                    placeholder="e.g. SBI, HDFC"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">IFSC Code</label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    className="form-input"
                    placeholder="SBIN0001234"
                    style={{ textTransform: "uppercase" }}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Bank Account Number</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="form-input"
                  placeholder="Enter account number"
                />
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">UPI ID (VPA)</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="form-input"
                placeholder="e.g. 9876543210@paytm"
              />
            </div>
          )}

          <button type="button" onClick={openConfirm} className="btn-primary-block" style={{ marginTop: 8 }}>
            Review &amp; Request Payout <Icon name="arrow-up-right" size={17} />
          </button>
        </div>

        <div className="ai-card" style={{ background: "var(--bg-secondary)" }}>
          <h4 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 13.5, fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="info" size={15} style={{ color: "var(--primary)" }} /> Payout Terms &amp; Processing
          </h4>
          <ul style={{ paddingLeft: 18, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            <li>All eligible wallet earnings and referral rewards are freely withdrawable above {formatMoney(minWithdrawal)}.</li>
            <li>Transparent {feePct}% gateway &amp; IMPS/UPI settlement fee applies.</li>
            <li>Requests are reviewed by Admin and settled within 2–24 business hours.</li>
          </ul>
        </div>

        <div style={{ marginTop: 18 }}>
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="clock" size={16} style={{ color: "var(--primary)" }} /> Payout History ({withdrawals.length})
          </h3>

          {withdrawals.length === 0 ? (
            <div className="ai-card" style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
              No withdrawal requests submitted yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {withdrawals.map((w) => {
                const pill =
                  w.status === "approved" || w.status === "processed"
                    ? "status-approved"
                    : w.status === "rejected"
                    ? "status-rejected"
                    : "status-pending";
                return (
                  <div className="ai-card" key={w.id} style={{ marginTop: 0, padding: 15 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div>
                        <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>
                          {w.withdrawal_number}
                        </span>
                        <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 800, color: "#fff", marginTop: 2 }}>
                          {formatMoney(w.amount)}{" "}
                          <span style={{ fontSize: 11.5, color: "var(--success)", fontWeight: 700 }}>
                            (Net: {formatMoney(w.net_amount)})
                          </span>
                        </div>
                      </div>
                      <span className={`status-pill ${pill}`}>
                        ● {w.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-secondary)",
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: "1px solid var(--line-soft)",
                        paddingTop: 8,
                      }}
                    >
                      <span>
                        {w.payout_method.toUpperCase()}: {w.payout_destination_ref || "-"}
                      </span>
                      <span>{formatDateTime(w.created_at)}</span>
                    </div>
                    {w.admin_remarks && (
                      <div style={{ marginTop: 8, background: "rgba(255,255,255,0.04)", padding: "7px 10px", borderRadius: 8, fontSize: 11, color: "var(--text-secondary)" }}>
                        <strong>Status Note:</strong> {w.admin_remarks}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Bottom Sheet */}
      <div className={`sheet-ov ${sheetOpen ? "show" : ""}`} onClick={() => setSheetOpen(false)} />
      <div className={`sheet ${sheetOpen ? "show" : ""}`}>
        <div className="bs-grab" />
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 800, textAlign: "center", marginBottom: 4 }}>
          Confirm Payout Request
        </h3>
        <p style={{ fontSize: 12, color: "var(--text-secondary)", textAlign: "center", marginBottom: 14 }}>
          Verify details before submitting for processing
        </p>

        <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: 16, padding: 14, marginBottom: 16, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ color: "var(--text-secondary)" }}>Requested Amount</span>
            <strong style={{ color: "#fff" }}>₹{numericAmount.toFixed(2)}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ color: "var(--text-secondary)" }}>Fee ({feePct}%)</span>
            <strong style={{ color: "var(--warning)" }}>₹{feeAmount.toFixed(2)}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, borderTop: "1px dashed var(--line-soft)", paddingTop: 8 }}>
            <span style={{ color: "#fff", fontWeight: 700 }}>Net Receivable</span>
            <strong style={{ color: "var(--success)", fontSize: 16 }}>₹{netAmount.toFixed(2)}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
            <span style={{ color: "var(--text-muted)" }}>Destination</span>
            <strong style={{ color: "var(--primary)" }}>
              {payoutType === "upi" ? `UPI: ${upiId}` : `Bank: ${accountNumber}`}
            </strong>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={() => setSheetOpen(false)} className="cf-no">
            Cancel
          </button>
          <button type="button" onClick={submitFinal} disabled={submitting} className="cf-yes">
            {submitting ? "Submitting..." : "Confirm & Submit"}
          </button>
        </div>
      </div>
    </>
  );
}
