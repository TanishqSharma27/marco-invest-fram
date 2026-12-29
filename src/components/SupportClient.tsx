"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { formatDateTime } from "@/lib/format";
import type { SupportTicketRow } from "@/lib/types";

export function SupportClient({
  isLoggedIn,
  telegramLink,
  supportEmail,
  tickets,
}: {
  isLoggedIn: boolean;
  telegramLink: string;
  supportEmail: string;
  tickets: SupportTicketRow[];
}) {
  const router = useRouter();
  const [category, setCategory] = useState("Payment / Recharge Verification");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const resp = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, subject, message }),
      });
      const res = await resp.json();
      setLoading(false);
      if (!res.ok) {
        setError(res.message || "Submission failed.");
        return;
      }
      setSuccess(res.message || "Support ticket submitted!");
      setSubject("");
      setMessage("");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <>
      <div className="hero" style={{ paddingBottom: 26 }}>
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Customer Support</span>
          <div />
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.84)", fontWeight: 600 }}>
            24/7 Priority AI &amp; Billing Helpdesk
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
          <span style={{ fontSize: 10.5, color: "var(--primary)", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>
            Live Channels
          </span>
          <h2 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 17, fontWeight: 700, margin: "4px 0 8px" }}>
            Official Support Desk
          </h2>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 14 }}>
            Need help with UPI verification, AI subscriptions, or payouts? Reach our team anytime.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <a
              href={telegramLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-block"
              style={{ padding: 12, fontSize: 13 }}
            >
              <Icon name="send" size={14} /> Telegram Desk
            </a>
            <a
              href={`mailto:${supportEmail}`}
              className="btn-primary-block"
              style={{
                padding: 12,
                fontSize: 13,
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                color: "#FFFFFF",
                boxShadow: "none",
              }}
            >
              <Icon name="mail" size={14} /> Email Us
            </a>
          </div>
        </div>

        <div className="ai-card">
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
            Submit Support Ticket
          </h3>
          {!isLoggedIn ? (
            <>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
                Please sign in to submit and track support tickets.
              </p>
              <Link href="/login" className="btn-buy">
                Sign In Now
              </Link>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Issue Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="form-input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="Payment / Recharge Verification">Payment / Recharge Verification</option>
                  <option value="AI Module Subscription">AI Module Subscription</option>
                  <option value="Withdrawal / Payout Inquiry">Withdrawal / Payout Inquiry</option>
                  <option value="Referral & Rewards">Referral &amp; Rewards</option>
                  <option value="Technical Issue">Technical Issue</option>
                  <option value="Other">Other Inquiry</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="form-input"
                  placeholder="Brief summary of your question"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="form-input"
                  rows={4}
                  placeholder="Include your UTR number, Order ID, or issue details..."
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary-block">
                {loading ? "Sending..." : "Send Ticket"} <Icon name="send" size={14} />
              </button>
            </form>
          )}
        </div>

        {tickets.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
              Your Inquiries ({tickets.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {tickets.map((t) => {
                const pill =
                  t.status === "answered"
                    ? "status-approved"
                    : t.status === "closed"
                    ? "status-rejected"
                    : "status-pending";
                return (
                  <div className="ai-card" key={t.id} style={{ marginTop: 0, padding: 15 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div>
                        <span style={{ fontSize: 10, color: "var(--primary)", fontWeight: 700 }}>
                          {t.ticket_number} • {t.category}
                        </span>
                        <h4 style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginTop: 2 }}>
                          {t.subject}
                        </h4>
                      </div>
                      <span className={`status-pill ${pill}`}>● {t.status}</span>
                    </div>
                    <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {t.message}
                    </p>
                    {t.admin_reply && (
                      <div style={{ background: "rgba(43,251,118,0.08)", borderLeft: "3px solid var(--primary)", padding: "9px 12px", borderRadius: 6, fontSize: 12, color: "#fff", marginTop: 10 }}>
                        <strong style={{ color: "var(--primary)", display: "block", marginBottom: 3 }}>
                          Support Reply:
                        </strong>
                        <span style={{ whiteSpace: "pre-wrap" }}>{t.admin_reply}</span>
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 8 }}>
                      {formatDateTime(t.created_at)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
