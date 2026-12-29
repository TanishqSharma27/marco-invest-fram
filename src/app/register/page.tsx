"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || searchParams.get("invite") || "";

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [refBy, setRefBy] = useState(initialRef);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          phone,
          password,
          confirmPassword,
          refBy,
          agreeTerms,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || "Registration failed.");
        setLoading(false);
        return;
      }
      if (data.hasSession) {
        router.push("/");
        router.refresh();
      } else {
        setNotice(data.message || "Account created! Please verify your email.");
        setLoading(false);
      }
    } catch {
      setError("Registration error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AppShell hideHeader hideBottomNav>
      <div className="auth-banner" style={{ height: 208 }}>
        <img
          src="/assets/images/logo.png"
          alt="Marco AI Tools"
          className="marco-logo-mask"
          style={{
            position: "relative",
            zIndex: 2,
            width: 265,
            maxWidth: "85%",
            height: "auto",
            maxHeight: 170,
            objectFit: "contain",
          }}
        />
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <Link className="auth-tabs__item" href="/login">
            Login
          </Link>
          <Link className="auth-tabs__item is-active" href="/register">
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

        {notice && (
          <div
            style={{
              background: "rgba(43,251,118,0.14)",
              border: "1px solid var(--primary)",
              color: "var(--primary)",
              padding: "11px 14px",
              borderRadius: 14,
              fontSize: 12.5,
              marginBottom: 14,
            }}
          >
            ✓ {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off">
          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="user" size={18} />
              </span>
              <input
                type="text"
                value={username}
                maxLength={50}
                placeholder="Enter Your Full Name"
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="mail" size={18} />
              </span>
              <input
                type="email"
                value={email}
                placeholder="Enter Email Address"
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="phone" size={18} />
              </span>
              <span className="k-field__code">+91</span>
              <input
                type="tel"
                value={phone}
                inputMode="numeric"
                maxLength={10}
                placeholder="Contact Phone Number"
                onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, "").slice(0, 10))}
                required
              />
            </div>
          </div>

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="lock" size={18} />
              </span>
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                minLength={6}
                maxLength={64}
                placeholder="Create New Password"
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

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="shield" size={18} />
              </span>
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                minLength={6}
                maxLength={64}
                placeholder="Confirm New Password"
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="k-field__eye"
                onClick={() => setShowConfirm((s) => !s)}
                aria-label="Toggle confirm password"
              >
                <Icon name={showConfirm ? "eye-off" : "eye"} size={18} />
              </button>
            </div>
          </div>

          <div className="k-field">
            <div className="k-field__box">
              <span className="k-field__icon">
                <Icon name="gift" size={18} />
              </span>
              <input
                type="text"
                value={refBy}
                maxLength={16}
                placeholder="Invitation Code (Optional)"
                onChange={(e) => setRefBy(e.target.value)}
              />
              {refBy && (
                <button
                  type="button"
                  onClick={() => setRefBy("")}
                  style={{ color: "var(--text-muted)", padding: 4 }}
                  title="Clear"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <label className="et-agree">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              required
            />
            <span>
              I have read and agree to{" "}
              <button
                type="button"
                onClick={() => setShowTerms(true)}
                style={{ color: "var(--primary)", fontWeight: 700, textDecoration: "underline" }}
              >
                Terms &amp; Conditions
              </button>
            </span>
          </label>

          <button type="submit" className="k-submit" disabled={loading}>
            <span>{loading ? "Creating Account..." : "Register Now"}</span>
            <span className="k-submit__arrow">
              <Icon name="arrow-right" size={19} />
            </span>
          </button>
        </form>

        <div className="k-footer">
          <span>
            Already have an account? <Link href="/login">Login</Link>
          </span>
        </div>
      </div>

      {/* Terms Modal */}
      <div
        className={`verification-modal-overlay ${showTerms ? "show" : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setShowTerms(false);
        }}
      >
        <div
          className="verification-modal"
          style={{ textAlign: "left", maxHeight: "80vh", overflowY: "auto" }}
        >
          <h3
            style={{
              fontFamily: "var(--font-heading), sans-serif",
              fontSize: 17,
              fontWeight: 800,
              marginBottom: 10,
              color: "var(--primary)",
            }}
          >
            Marco AI Tools - Terms &amp; Conditions
          </h3>
          <p
            style={{
              fontSize: 12.5,
              color: "var(--text-secondary)",
              lineHeight: 1.65,
              marginBottom: 16,
            }}
          >
            1. You must be 18+ years old to use Marco AI Tools.
            <br />
            <br />
            2. AI Module plans provide model compute credits and daily returns based on the configured duration.
            <br />
            <br />
            3. Manual UPI recharges are verified by our finance team via UTR reference.
            <br />
            <br />
            4. Withdrawals of eligible balances are transparent and processed to your verified Bank/UPI details.
          </p>
          <button
            type="button"
            onClick={() => setShowTerms(false)}
            className="btn-primary-block"
            style={{ padding: 12 }}
          >
            I Understand
          </button>
        </div>
      </div>
    </AppShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="app-container no-bottom-nav" />}>
      <RegisterFormInner />
    </Suspense>
  );
}
