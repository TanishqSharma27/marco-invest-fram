"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { sanitizeRedirect } from "@/lib/format";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = sanitizeRedirect(searchParams.get("redirect"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || "Invalid email address or password.");
        setLoading(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Login service error. Please try again.");
      setLoading(false);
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
            width: 275,
            maxWidth: "86%",
            height: "auto",
            maxHeight: 178,
            objectFit: "contain",
          }}
        />
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <Link className="auth-tabs__item is-active" href="/login">
            Login
          </Link>
          <Link className="auth-tabs__item" href="/register">
            Register
          </Link>
        </div>

        {error && (
          <div
            style={{
              background: "rgba(239,68,68,0.14)",
              border: "1px solid var(--error)",
              color: "var(--error)",
              padding: "11px 14px",
              borderRadius: 14,
              fontSize: 12.5,
              marginBottom: 14,
            }}
          >
            ✕ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off">
          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="mail" size={19} />
              </span>
              <input
                type="email"
                name="email"
                value={email}
                placeholder="Enter Email Address"
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="lock" size={19} />
              </span>
              <input
                type={showPwd ? "text" : "password"}
                name="password"
                value={password}
                maxLength={64}
                placeholder="Enter your password"
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="k-field__eye"
                onClick={() => setShowPwd((s) => !s)}
                aria-label="Toggle password"
              >
                <Icon name={showPwd ? "eye-off" : "eye"} size={18} />
              </button>
            </div>
          </div>

          <div style={{ textAlign: "right", marginBottom: 8 }}>
            <Link
              href="/forgot-password"
              style={{ fontSize: 12, fontWeight: 600, color: "var(--primary)" }}
            >
              Forgot Password?
            </Link>
          </div>

          <button type="submit" className="k-submit" disabled={loading}>
            <span>{loading ? "Signing In..." : "Login Now"}</span>
            <span className="k-submit__arrow">
              <Icon name="arrow-right" size={19} />
            </span>
          </button>
        </form>

        <div className="k-footer">
          <span>
            Don&apos;t have an account? <Link href="/register">Register</Link>
          </span>
        </div>
      </div>
    </AppShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="app-container no-bottom-nav" />}>
      <LoginFormInner />
    </Suspense>
  );
}
