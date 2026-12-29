import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { Icon } from "@/components/Icon";
import { ToastHost } from "@/components/Toast";
import { formatMoney } from "@/lib/format";

export function AppShell({
  children,
  siteName = "Marco AI Tools",
  userBalance,
  unreadCount = 0,
  hideHeader = false,
  hideBottomNav = false,
  isLoggedIn = false,
}: {
  children: React.ReactNode;
  siteName?: string;
  userBalance?: number;
  unreadCount?: number;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
  isLoggedIn?: boolean;
}) {
  return (
    <div className={`app-container ${hideBottomNav ? "no-bottom-nav" : ""}`}>
      {!hideHeader && (
        <header className="app-header">
          <Link href="/" className="header-brand">
            <div className="brand-icon">
              <img
                src="/assets/images/logo.png"
                alt={siteName}
                className="brand-logo-img marco-logo-mask"
              />
            </div>
            <div className="brand-title">{siteName}</div>
          </Link>
          <div className="header-actions">
            {isLoggedIn ? (
              <>
                <Link
                  href="/recharge"
                  className="header-bal-pill"
                  title="Available Balance"
                >
                  <span>{formatMoney(userBalance ?? 0)}</span>
                </Link>
                <Link
                  href="/notifications"
                  className="icon-btn"
                  title="Notifications"
                >
                  <Icon name="bell" size={17} />
                  {unreadCount > 0 && <span className="badge-dot" />}
                </Link>
              </>
            ) : (
              <Link
                href="/login"
                className="btn-buy"
                style={{ padding: "6px 14px", fontSize: 12 }}
              >
                Login
              </Link>
            )}
          </div>
        </header>
      )}
      {children}
      {!hideBottomNav && <BottomNav />}
      <ToastHost />
    </div>
  );
}
