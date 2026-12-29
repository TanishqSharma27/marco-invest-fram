"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const resp = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await resp.json();
      setLoading(false);
      if (!data.ok) {
        setError(data.message || "Could not send recovery link.");
        return;
      }
      setSuccess(data.message || "Recovery link sent to your email.");
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <AppShell hideHeader hideBottomNav>
      <div className="auth-banner">
        <img
          src="/assets/images/logo.png"
          alt="Marco AI Tools"
          className="marco-logo-mask"
          style={{
            position: "relative",
            zIndex: 2,
            width: 245,
            maxWidth: "82%",
            height: "auto",
            maxHeight: 160,
            objectFit: "contain",
          }}
        />
      </div>

      <div className="auth-card">
        <h1
          style={{
            fontFamily: "var(--font-heading), sans-serif",
            fontSize: 20,
            fontWeight: 800,
            textAlign: "center",
            marginBottom: 6,
          }}
        >
          Reset Your Password
        </h1>
        <p
          style={{
            fontSize: 12.5,
            color: "var(--text-secondary)",
            textAlign: "center",
            marginBottom: 18,
          }}
        >
          Enter your registered email address to receive a password recovery link.
        </p>

        {error && (
          <div style={{ background: "rgba(239,68,68,0.14)", border: "1px solid var(--error)", color: "var(--error)", padding: "11px 14px", borderRadius: 14, fontSize: 12.5, marginBottom: 14 }}>
            ✕ {error}
          </div>
        )}
        {success && (
          <div style={{ background: "rgba(43,251,118,0.14)", border: "1px solid var(--primary)", color: "var(--primary)", padding: "11px 14px", borderRadius: 14, fontSize: 12.5, marginBottom: 14 }}>
            ✓ {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="mail" size={19} />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Email Address"
                required
                autoFocus
              />
            </div>
          </div>
          <button type="submit" className="k-submit" disabled={loading}>
            <span>{loading ? "Sending Link..." : "Send Recovery Link"}</span>
            <span className="k-submit__arrow">
              <Icon name="arrow-right" size={19} />
            </span>
          </button>
        </form>

        <div className="k-footer">
          <Link href="/login">← Back to Login</Link>
        </div>
      </div>
    </AppShell>
  );
}
