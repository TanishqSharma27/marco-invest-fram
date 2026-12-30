"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { QrCode } from "@/components/QrCode";
import { copyToClipboard } from "@/components/Toast";
import { buildUpiUri, formatMoney } from "@/lib/format";

const PRESET_AMOUNTS = [250, 500, 720, 1000, 2000, 4785];
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function RechargeClient({
  balance,
  minRecharge,
  initialAmount,
  upiId,
  merchantName,
  orderNumber,
  linkedProduct,
}: {
  balance: number;
  minRecharge: number;
  initialAmount: number;
  upiId: string;
  merchantName: string;
  orderNumber: string;
  linkedProduct: { id: string; name: string; ai_model: string } | null;
}) {
  const [amount, setAmount] = useState(initialAmount);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const upiUri = buildUpiUri(upiId, merchantName, amount || 0, `MarcoAI ${orderNumber}`);

  function clearScreenshot() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setScreenshot(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      clearScreenshot();
      return;
    }
    if (!ALLOWED_MIME.has(file.type)) {
      clearScreenshot();
      setError("Invalid file type. Please upload a JPEG, PNG, or WebP screenshot.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      clearScreenshot();
      setError("Screenshot is too large. Maximum allowed size is 5 MB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setScreenshot(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!screenshot) {
      setError("Please upload your payment screenshot before submitting.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("amount", String(amount));
      formData.append("order_number", orderNumber);
      formData.append("linked_item", String(linkedProduct?.id ?? 0));
      formData.append("screenshot", screenshot);

      const resp = await fetch("/api/recharge", {
        method: "POST",
        body: formData,
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      setLoading(false);
      if (!resp.ok || !res.ok) {
        setError(res.message || "Submission failed.");
        return;
      }
      clearScreenshot();
      setShowModal(true);
    } catch {
      setLoading(false);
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
          <span className="top__title">Account Recharge</span>
          <Link href="/payment-history" className="top__share" aria-label="History">
            <Icon name="file-text" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Available Wallet Balance
          </div>
          <div className="hero__v">{formatMoney(balance)}</div>
        </div>
      </div>

      <div className="seg">
        <Link href="/recharge" className="on">
          <Icon name="plus-circle" size={18} />
          <span>Recharge</span>
        </Link>
        <Link href="/withdraw">
          <Icon name="arrow-up-circle" size={18} />
          <span>Withdraw</span>
        </Link>
      </div>

      <div className="content" style={{ paddingBottom: 32 }}>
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

        {linkedProduct && (
          <div
            style={{
              marginTop: 14,
              background: "rgba(43,251,118,0.12)",
              border: "1px solid rgba(43,251,118,0.38)",
              padding: "12px 14px",
              borderRadius: 16,
              fontSize: 12.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 10, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase" }}>
                Activating AI Plan
              </div>
              <strong style={{ color: "#fff" }}>{linkedProduct.name}</strong>
            </div>
            <span className="p-model-pill">{linkedProduct.ai_model}</span>
          </div>
        )}

        <div className="ai-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Step 1 • Deposit Amount
            </span>
            <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>
              Min: {formatMoney(minRecharge)}
            </span>
          </div>

          <div style={{ position: "relative", marginBottom: 12 }}>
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
              value={amount}
              min={minRecharge}
              step={10}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
            />
          </div>

          <div className="chip-grid">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                className={`amount-chip ${amount === amt ? "active" : ""}`}
                onClick={() => setAmount(amt)}
              >
                {formatMoney(amt)}
              </button>
            ))}
          </div>
        </div>

        <div className="ai-card" style={{ borderColor: "var(--border-glow)", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Step 2 • Scan UPI QR
            </span>
            <span style={{ fontSize: 11, color: "var(--success)", fontWeight: 700 }}>
              Order: {orderNumber}
            </span>
          </div>

          <div className="qr-container">
            <QrCode value={upiUri} size={176} />
          </div>

          <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 24, fontWeight: 800, color: "var(--primary)" }}>
            {formatMoney(amount)}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>
            Pay to <strong style={{ color: "#fff" }}>{merchantName}</strong>
          </div>

          <div
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: 14,
              padding: "11px 13px",
              textAlign: "left",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <span style={{ fontSize: 10, color: "var(--text-muted)", display: "block", textTransform: "uppercase", fontWeight: 700 }}>
                Official UPI ID
              </span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", wordBreak: "break-all" }}>
                {upiId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(upiId, "UPI ID copied!")}
              className="btn-copy"
            >
              Copy
            </button>
          </div>

          <a href={upiUri} className="btn-primary-block" style={{ padding: 13, fontSize: 13.5 }}>
            <Icon name="external-link" size={16} /> Open GPay / PhonePe / Paytm
          </a>
        </div>

        <div className="ai-card">
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6, display: "block", marginBottom: 6 }}>
            Step 3 • Upload Payment Proof
          </span>
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
            Upload Payment Screenshot
          </h3>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Payment Screenshot (JPEG, PNG, or WebP • Max 5 MB) *</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="form-input"
                onChange={handleFileChange}
                style={{ padding: "10px 12px" }}
              />
              {previewUrl && screenshot && (
                <div
                  style={{
                    marginTop: 12,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-glow)",
                    borderRadius: 14,
                    padding: 10,
                    textAlign: "center",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Payment screenshot preview"
                    style={{
                      maxHeight: 260,
                      width: "auto",
                      maxWidth: "100%",
                      margin: "0 auto",
                      borderRadius: 10,
                      objectFit: "contain",
                    }}
                  />
                  <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 8 }}>
                    {screenshot.name} ({(screenshot.size / 1024).toFixed(0)} KB)
                  </div>
                  <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn-copy"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Replace Image
                    </button>
                    <button
                      type="button"
                      className="btn-copy"
                      style={{ borderColor: "var(--error)", color: "var(--error)", background: "rgba(239,68,68,0.1)" }}
                      onClick={clearScreenshot}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
              <small style={{ color: "var(--text-muted)", fontSize: 11, marginTop: 6, display: "block" }}>
                Upload a clear screenshot of the completed UPI payment receipt. Stored securely and privately for admin review.
              </small>
            </div>

            <button type="submit" className="btn-primary-block" disabled={loading || !screenshot}>
              <Icon name="check-circle" size={17} /> {loading ? "Uploading & Submitting..." : "Submit Payment Screenshot"}
            </button>
          </form>
        </div>

        <div className="ai-card" style={{ background: "var(--bg-secondary)" }}>
          <h4 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 13.5, fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="shield" size={15} style={{ color: "var(--primary)" }} /> Payment Guidelines
          </h4>
          <ol style={{ paddingLeft: 18, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            <li>Select an amount (min {formatMoney(minRecharge)}) and pay the exact figure via any UPI app.</li>
            <li>Upload the payment screenshot (JPEG, PNG, or WebP, max 5 MB) and tap Submit.</li>
            <li>Payments remain <strong>Pending Admin Approval</strong> until funds are verified in our bank account.</li>
          </ol>
        </div>
      </div>

      {/* Payment Verification Modal */}
      <div className={`verification-modal-overlay ${showModal ? "show" : ""}`}>
        <div className="verification-modal">
          <div className="spinner-pulse" />
          <h2 className="v-title">Payment Verification in Progress</h2>
          <div className="v-status-badge">
            <span style={{ display: "inline-block", width: 8, height: 8, background: "var(--warning)", borderRadius: "50%" }} />
            Status: Pending Admin Approval
          </div>
          <p className="v-text" style={{ color: "#fff", fontWeight: 600, marginBottom: 8 }}>
            Your payment details have been submitted successfully.
          </p>
          <p className="v-text">
            Please wait while your payment is being verified. Once confirmed by admin, your balance and AI modules will be updated automatically.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Link href="/payment-history" className="btn-primary-block" style={{ padding: 12, fontSize: 13 }}>
              Check Status
            </Link>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn-primary-block"
              style={{
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                color: "var(--text-secondary)",
                padding: 12,
                fontSize: 13,
                boxShadow: "none",
              }}
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
