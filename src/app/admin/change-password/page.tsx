"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminChangePasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const res = await resp.json();
      setLoading(false);
      if (!res.ok) {
        setError(res.message || "Failed to update password.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Network error.");
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-glow)",
          borderRadius: 20,
          maxWidth: 480,
          width: "100%",
          padding: 35,
          boxShadow: "0 20px 50px rgba(0,0,0,0.7), var(--glow-shadow)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 14px",
              borderRadius: 20,
              background: "rgba(245,158,11,0.15)",
              color: "var(--warning)",
              border: "1px solid rgba(245,158,11,0.3)",
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 20,
            }}
          >
            ⚠️ Security Requirement
          </div>
          <h1 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
            Update Temporary Password
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            You are logging in with a temporary setup password. For security compliance, please set a new personal administrator password before accessing the console.
          </p>
        </div>

        {error && (
          <div style={{ background: "rgba(239,68,68,0.15)", border: "1px solid var(--error)", color: "var(--error)", padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 20 }}>
            ✕ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">New Administrator Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="form-input"
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="form-input"
              placeholder="Re-enter new password"
              minLength={8}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary-block" style={{ marginTop: 10 }}>
            {loading ? "Saving..." : "Save Password & Continue to Dashboard →"}
          </button>
        </form>
      </div>
    </div>
  );
}
