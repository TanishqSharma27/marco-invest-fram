"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const res = await resp.json();
      setLoading(false);
      if (!res.ok) {
        setError(res.message || "Invalid administrator credentials.");
        return;
      }
      router.push(res.mustChangePassword ? "/admin/change-password" : "/admin");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Authentication service error.");
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: "var(--bg-primary)",
      }}
    >
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-glow)",
          borderRadius: 20,
          maxWidth: 440,
          width: "100%",
          padding: 35,
          boxShadow: "0 20px 50px rgba(0,0,0,0.7), var(--glow-shadow)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div
            style={{
              background: "#040A06",
              border: "1px solid rgba(43,251,118,0.35)",
              borderRadius: 16,
              padding: "10px 14px",
              display: "inline-block",
              marginBottom: 14,
            }}
          >
            <img
              src="/assets/images/logo.png"
              alt="Marco AI Tools"
              className="marco-logo-mask"
              style={{ width: 190, maxWidth: "100%", height: "auto" }}
            />
          </div>
          <h1 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 21, fontWeight: 700, marginBottom: 4 }}>
            Marco AI Admin Console
          </h1>
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Authorized personnel console</p>
        </div>

        {error && (
          <div
            style={{
              background: "rgba(239,68,68,0.15)",
              border: "1px solid var(--error)",
              color: "var(--error)",
              padding: 12,
              borderRadius: 8,
              fontSize: 13,
              marginBottom: 20,
            }}
          >
            ✕ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Administrator Email or Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="form-input"
              placeholder="e.g. admin@domain.com"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
              placeholder="Enter administrative password"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary-block" style={{ marginTop: 10 }}>
            {loading ? "Authenticating..." : "Access Admin Console →"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 25 }}>
          <Link href="/" style={{ color: "var(--primary)", fontSize: 12, fontWeight: 600 }}>
            ← Back to Public Application
          </Link>
        </div>
      </div>
    </div>
  );
}
