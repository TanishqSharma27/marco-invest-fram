"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { copyToClipboard } from "@/components/Toast";
import { formatMoney } from "@/lib/format";

export function ProfileClient({
  user,
  unreadNotifs,
}: {
  user: {
    id: string;
    username: string;
    phone: string;
    avatar: string;
    vip_level: string;
    referral_code: string;
    balance: number;
    ai_credits: number;
    total_earnings: number;
  };
  unreadNotifs: number;
}) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const resp = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const res = await resp.json();
      setLoading(false);
      if (!res.ok) {
        setError(res.message || "Update failed.");
        return;
      }
      setSuccess(res.message || "Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  async function handleLogout() {
    if (!window.confirm("Sign out of Marco AI Tools?")) return;
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const menu = [
    { href: "/my-modules", icon: "cpu", color: "#2BFB76", label: "My AI Modules & Daily Income" },
    { href: "/profit", icon: "bar-chart-2", color: "#FFFFFF", label: "Profit & Transaction History" },
    { href: "/payment-history", icon: "file-text", color: "#2BFB76", label: "Recharge & UTR History" },
    { href: "/bank-details", icon: "credit-card", color: "#2BFB76", label: "Bank & UPI Payout Account" },
    { href: "/referral", icon: "gift", color: "#F59E0B", label: "Invite Friends & Referral Link" },
    {
      href: "/notifications",
      icon: "bell",
      color: "#2BFB76",
      label: `Notifications${unreadNotifs > 0 ? ` (${unreadNotifs})` : ""}`,
    },
    { href: "/support", icon: "help-circle", color: "#FFFFFF", label: "Customer Support Desk" },
  ];

  return (
    <>
      <div className="hero" style={{ paddingBottom: 66 }}>
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">My Account</span>
          <Link href="/notifications" className="top__share" aria-label="Notifications" style={{ position: "relative" }}>
            <Icon name="bell" size={19} />
            {unreadNotifs > 0 && <span className="badge-dot" style={{ top: 8, right: 8 }} />}
          </Link>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 8, position: "relative", zIndex: 2 }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <img
              src={user.avatar || "/assets/images/avatar-default.svg"}
              style={{
                width: 62,
                height: 62,
                borderRadius: "50%",
                border: "2px solid rgba(43,251,118,0.7)",
                background: "#060D09",
                objectFit: "cover",
              }}
              alt="Avatar"
            />
            <span
              style={{
                position: "absolute",
                bottom: -4,
                right: -4,
                background: "var(--primary)",
                color: "var(--primary-ink)",
                fontSize: 9.5,
                fontWeight: 800,
                padding: "2px 6px",
                borderRadius: 999,
                border: "2px solid #060D09",
              }}
            >
              {user.vip_level}
            </span>
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 19, fontWeight: 800, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.username}
            </div>
            <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.82)", marginTop: 2 }}>
              {user.phone} • ID #{user.id.slice(0, 8)}
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(user.referral_code, "Referral code copied!")}
              style={{
                marginTop: 5,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 9px",
                borderRadius: 999,
                background: "rgba(6,13,9,0.5)",
                fontSize: 11,
                fontWeight: 700,
                color: "var(--primary)",
              }}
            >
              Code: {user.referral_code} <Icon name="copy" size={11} />
            </button>
          </div>
        </div>
      </div>

      <div className="sum-card-3">
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="credit-card" size={17} />
          </div>
          <div className="sum-v" style={{ color: "var(--primary)" }}>
            {formatMoney(user.balance)}
          </div>
          <div className="sum-k">Balance</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="cpu" size={17} />
          </div>
          <div className="sum-v">{Number(user.ai_credits).toLocaleString("en-IN")}</div>
          <div className="sum-k">AI Credits</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="trending-up" size={17} />
          </div>
          <div className="sum-v" style={{ color: "var(--success)" }}>
            {formatMoney(user.total_earnings)}
          </div>
          <div className="sum-k">Total Income</div>
        </div>
      </div>

      <div className="content" style={{ paddingBottom: 36 }}>
        {success && (
          <div style={{ marginTop: 14, background: "rgba(43,251,118,0.15)", border: "1px solid var(--primary)", color: "var(--primary)", padding: 12, borderRadius: 14, fontSize: 13 }}>
            ✓ {success}
          </div>
        )}
        {error && (
          <div style={{ marginTop: 14, background: "rgba(239,68,68,0.15)", border: "1px solid var(--error)", color: "var(--error)", padding: 12, borderRadius: 14, fontSize: 13 }}>
            ✕ {error}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
          <Link href="/recharge" className="ai-card" style={{ marginTop: 0, padding: "13px 6px", textAlign: "center" }}>
            <Icon name="plus-circle" size={20} style={{ color: "var(--primary)", margin: "0 auto 5px" }} />
            <div style={{ fontSize: 12, fontWeight: 700 }}>Recharge</div>
          </Link>
          <Link href="/withdraw" className="ai-card" style={{ marginTop: 0, padding: "13px 6px", textAlign: "center" }}>
            <Icon name="arrow-up-circle" size={20} style={{ color: "var(--primary)", margin: "0 auto 5px" }} />
            <div style={{ fontSize: 12, fontWeight: 700 }}>Withdraw</div>
          </Link>
          <Link href="/profit" className="ai-card" style={{ marginTop: 0, padding: "13px 6px", textAlign: "center" }}>
            <Icon name="activity" size={20} style={{ color: "#FFFFFF", margin: "0 auto 5px" }} />
            <div style={{ fontSize: 12, fontWeight: 700 }}>Ledger</div>
          </Link>
        </div>

        <div className="ai-card" style={{ padding: 0, overflow: "hidden" }}>
          {menu.map((item, idx) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "15px 16px",
                borderBottom: idx < menu.length - 1 ? "1px solid var(--line-soft)" : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: item.color,
                  }}
                >
                  <Icon name={item.icon} size={17} />
                </div>
                <span style={{ fontWeight: 600, fontSize: 13.5, color: "#fff" }}>{item.label}</span>
              </div>
              <Icon name="chevron-right" size={16} style={{ color: "var(--text-muted)" }} />
            </Link>
          ))}
        </div>

        <div className="ai-card">
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="lock" size={16} style={{ color: "var(--primary)" }} /> Change Account Password
          </h3>
          <form onSubmit={handlePassword}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="form-input"
                placeholder="Enter current password"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input"
                placeholder="Minimum 6 characters"
                required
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
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary-block" style={{ padding: 12, fontSize: 13.5 }}>
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-primary-block"
          style={{
            marginTop: 14,
            background: "rgba(239,68,68,0.14)",
            border: "1px solid rgba(239,68,68,0.45)",
            color: "var(--error)",
            boxShadow: "none",
          }}
        >
          <Icon name="log-out" size={16} /> Log Out
        </button>
      </div>
    </>
  );
}
