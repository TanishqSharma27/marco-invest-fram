"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase.auth.updateUser({ password });
      setLoading(false);
      if (updErr) {
        setError(updErr.message);
        return;
      }
      setSuccess("Password updated! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1200);
    } catch {
      setLoading(false);
      setError("Could not update password. Open the recovery link from your email again.");
    }
  }

  return (
    <AppShell hideHeader hideBottomNav>
      <div className="auth-banner">
        <img
          src="/assets/images/logo.png"
          alt="Marco AI Tools"
          className="marco-logo-mask"
          style={{ position: "relative", zIndex: 2, width: 245, maxWidth: "82%", height: "auto", maxHeight: 160, objectFit: "contain" }}
        />
      </div>

      <div className="auth-card">
        <h1 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 20, fontWeight: 800, textAlign: "center", marginBottom: 6 }}>
          Set New Password
        </h1>
        <p style={{ fontSize: 12.5, color: "var(--text-secondary)", textAlign: "center", marginBottom: 18 }}>
          Enter your new password below.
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
              <span className="k-field__icon"><Icon name="lock" size={19} /></span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} placeholder="New Password" required />
            </div>
          </div>
          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon"><Icon name="shield" size={19} /></span>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={6} placeholder="Confirm New Password" required />
            </div>
          </div>
          <button type="submit" className="k-submit" disabled={loading}>
            <span>{loading ? "Updating..." : "Update Password"}</span>
            <span className="k-submit__arrow"><Icon name="arrow-right" size={19} /></span>
          </button>
        </form>

        <div className="k-footer">
          <Link href="/login">← Back to Login</Link>
        </div>
      </div>
    </AppShell>
  );
}
