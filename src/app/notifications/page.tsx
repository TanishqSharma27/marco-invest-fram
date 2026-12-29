import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { MarkAllReadButton } from "@/components/MarkAllReadButton";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { NotificationRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const db = createServiceSupabase();

  const [{ data: notifs }, { data: reads }] = await Promise.all([
    db
      .from("notifications")
      .select("*")
      .or(`user_id.eq.${user.id},user_id.is.null`)
      .order("created_at", { ascending: false })
      .limit(50),
    db.from("notification_reads").select("notification_id").eq("user_id", user.id),
  ]);

  const readSet = new Set((reads ?? []).map((r) => r.notification_id));
  const notifications: NotificationRow[] = (notifs ?? []).map((n) => ({
    ...n,
    is_read: readSet.has(n.id),
  }));

  return (
    <AppShell hideHeader isLoggedIn>
      <div className="hero" style={{ paddingBottom: 24 }}>
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Notifications</span>
          <MarkAllReadButton />
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.84)", fontWeight: 600 }}>
            Account Alerts, Payouts &amp; Announcements
          </div>
        </div>
      </div>

      <div className="content" style={{ paddingTop: 14, paddingBottom: 36 }}>
        {notifications.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "38px 20px" }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: "50%",
                background: "rgba(43,251,118,0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
                color: "var(--primary)",
              }}
            >
              <Icon name="bell" size={26} />
            </div>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
              All Caught Up!
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              No notifications or system announcements yet.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {notifications.map((n) => {
              const iconColor =
                n.type === "success"
                  ? "var(--success)"
                  : n.type === "warning"
                  ? "var(--warning)"
                  : n.type === "alert"
                  ? "var(--error)"
                  : "var(--primary)";
              return (
                <div
                  className="ai-card"
                  key={n.id}
                  style={{
                    marginTop: 0,
                    padding: 15,
                    position: "relative",
                    borderColor: n.is_read ? "var(--border-color)" : "var(--border-glow)",
                  }}
                >
                  {!n.is_read && (
                    <span
                      style={{
                        position: "absolute",
                        top: 14,
                        right: 14,
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: "var(--primary)",
                        boxShadow: "0 0 6px var(--primary)",
                      }}
                    />
                  )}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ color: iconColor, marginTop: 2, flexShrink: 0 }}>
                      <Icon name={n.type === "success" ? "check-circle" : "bell"} size={18} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 4, paddingRight: 16 }}>
                        {n.title}
                      </h4>
                      <p style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: 8, whiteSpace: "pre-wrap" }}>
                        {n.message}
                      </p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                          {formatDateTime(n.created_at)}
                        </span>
                        {n.link_url && (
                          <Link href={n.link_url} style={{ fontSize: 11.5, color: "var(--primary)", fontWeight: 700 }}>
                            Open →
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
