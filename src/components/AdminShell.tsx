"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { ToastHost } from "@/components/Toast";

export function AdminShell({
  title,
  adminUsername,
  pendingPayments,
  pendingWithdrawals,
  openTickets,
  children,
}: {
  title: string;
  adminUsername: string;
  pendingPayments: number;
  pendingWithdrawals: number;
  openTickets: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const navLink = (href: string, icon: string, label: string, badge?: number, badgePrimary?: boolean) => {
    const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
    return (
      <Link href={href} className={`admin-nav-item ${active ? "active" : ""}`}>
        <div className="nav-item-left">
          <Icon name={icon} size={16} />
          <span>{label}</span>
        </div>
        {badge && badge > 0 ? (
          <span
            className="nav-badge"
            style={badgePrimary ? { background: "var(--primary)", color: "var(--primary-ink)" } : undefined}
          >
            {badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand">
          <div className="brand-icon">
            <img src="/assets/images/logo.jpg" alt="Marco AI" className="brand-logo-img" />
          </div>
          <div className="brand-title">Marco AI Admin</div>
        </Link>

        <div className="nav-section-title">Core Management</div>
        {navLink("/admin", "grid", "Dashboard")}
        {navLink("/admin/payments", "check-circle", "Payment Verification", pendingPayments)}
        {navLink("/admin/withdrawals", "arrow-up-circle", "Payout Requests", pendingWithdrawals)}
        {navLink("/admin/users", "users", "User Management")}

        <div className="nav-section-title">AI Engine &amp; Catalog</div>
        {navLink("/admin/products", "cpu", "AI Modules (Products)")}
        {navLink("/admin/categories", "layers", "AI Categories")}
        {navLink("/admin/subscriptions", "zap", "Active Subscriptions")}

        <div className="nav-section-title">Finance &amp; Gateway</div>
        {navLink("/admin/daily-income", "clock", "Daily Income Monitor")}
        {navLink("/admin/upi-settings", "credit-card", "UPI Settings")}
        {navLink("/admin/referrals", "gift", "Referral Management")}
        {navLink("/admin/transactions", "activity", "Transaction Logs")}

        <div className="nav-section-title">System &amp; Support</div>
        {navLink("/admin/notifications", "bell", "Send Broadcast")}
        {navLink("/admin/support", "help-circle", "Customer Support", openTickets, true)}
        {navLink("/admin/settings", "settings", "Website Settings")}
        {navLink("/admin/reports", "database", "Reports & Finance")}
        {navLink("/admin/audit-logs", "shield", "Audit Logs")}

        <div style={{ marginTop: "auto", padding: "18px 22px", borderTop: "1px solid var(--border-color)" }}>
          <button
            type="button"
            onClick={signOut}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "var(--error)",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <Icon name="log-out" size={16} /> Sign Out Admin
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-topbar">
          <div className="topbar-title">{title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Link
              href="/"
              target="_blank"
              style={{
                color: "var(--primary)",
                fontSize: 13,
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Icon name="external-link" size={14} /> View User App
            </Link>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Signed in as <strong style={{ color: "#fff" }}>{adminUsername}</strong>
            </div>
          </div>
        </div>
        <div className="admin-content">{children}</div>
      </div>
      <ToastHost />
    </div>
  );
}
