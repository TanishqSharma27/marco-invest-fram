import Link from "next/link";
import { AdminPageFrame } from "@/components/AdminPageFrame";
import { Icon } from "@/components/Icon";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const db = createServiceSupabase();

  const [
    { count: totalUsers },
    { data: approvedPays },
    { count: activeSubs },
    { count: pendingPayments },
    { data: recentPayments },
    { data: recentWithdrawals },
  ] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("payments").select("amount").eq("verification_status", "approved"),
    db
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString()),
    db.from("payments").select("id", { count: "exact", head: true }).eq("verification_status", "pending"),
    db
      .from("payments")
      .select("id, amount, payment_reference, created_at, profiles(username), orders(order_number, order_type)")
      .eq("verification_status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
    db
      .from("withdrawal_requests")
      .select("id, withdrawal_number, amount, net_amount, payout_method, payout_destination_ref, created_at, profiles(username)")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const totalRevenue = (approvedPays ?? []).reduce((s, r) => s + Number(r.amount), 0);

  return (
    <AdminPageFrame title="Admin Dashboard">
      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Total Registered Users</span>
            <div className="stat-val">{(totalUsers ?? 0).toLocaleString("en-IN")}</div>
            <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600 }}>Active Platform Accounts</span>
          </div>
          <div className="stat-icon">
            <Icon name="users" size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span className="stat-lbl">Verified Revenue</span>
            <div className="stat-val">{formatMoney(totalRevenue)}</div>
            <span style={{ fontSize: 11, color: "var(--success)", fontWeight: 600 }}>Approved UPI Payments</span>
          </div>
          <div className="stat-icon">
            <Icon name="dollar-sign" size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span className="stat-lbl">Active AI Subscriptions</span>
            <div className="stat-val">{(activeSubs ?? 0).toLocaleString("en-IN")}</div>
            <span style={{ fontSize: 11, color: "#fff", fontWeight: 600 }}>Installed Modules</span>
          </div>
          <div className="stat-icon">
            <Icon name="zap" size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span className="stat-lbl">Pending Verification</span>
            <div className="stat-val" style={{ color: "var(--warning)" }}>
              {pendingPayments ?? 0}
            </div>
            <span style={{ fontSize: 11, color: "var(--warning)", fontWeight: 600 }}>Requires Admin Approval</span>
          </div>
          <div className="stat-icon" style={{ background: "var(--warning)", color: "#000" }}>
            <Icon name="clock" size={22} />
          </div>
        </div>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div>
            <div className="table-title">Pending Payment Verifications (UPI UTR)</div>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Verify customer bank reference numbers and approve to credit balance
            </span>
          </div>
          <Link href="/admin/payments" className="btn-action btn-action-primary">
            View All Payments →
          </Link>
        </div>

        {!recentPayments || recentPayments.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            ✓ All payments are verified. No pending transactions waiting.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order &amp; Date</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>UTR Reference</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {recentPayments.map((p: Record<string, unknown>) => {
                const u = (p.profiles ?? {}) as Record<string, unknown>;
                const o = (p.orders ?? {}) as Record<string, unknown>;
                return (
                  <tr key={String(p.id)}>
                    <td>
                      <strong style={{ color: "var(--primary)" }}>{String(o.order_number ?? "")}</strong>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {formatDateTime(String(p.created_at))}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{String(u.username ?? "")}</div>
                    </td>
                    <td>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800 }}>
                        {formatMoney(p.amount as number)}
                      </div>
                    </td>
                    <td>
                      <span style={{ background: "var(--bg-secondary)", padding: "4px 8px", borderRadius: 6, fontFamily: "monospace", fontWeight: 700, color: "var(--primary)", border: "1px solid var(--border-glow)" }}>
                        {String(p.payment_reference ?? "")}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill status-active">{String(o.order_type ?? "")}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div>
            <div className="table-title">Pending Withdrawal Requests</div>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              User requested payouts to bank accounts or UPI
            </span>
          </div>
          <Link href="/admin/withdrawals" className="btn-action btn-action-primary">
            View All Payouts →
          </Link>
        </div>

        {!recentWithdrawals || recentWithdrawals.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            ✓ No pending withdrawal requests awaiting review.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ref &amp; Time</th>
                <th>User</th>
                <th>Gross / Net</th>
                <th>Payout Destination</th>
              </tr>
            </thead>
            <tbody>
              {recentWithdrawals.map((w: Record<string, unknown>) => {
                const u = (w.profiles ?? {}) as Record<string, unknown>;
                return (
                  <tr key={String(w.id)}>
                    <td>
                      <strong style={{ color: "var(--primary)" }}>{String(w.withdrawal_number)}</strong>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {formatDateTime(String(w.created_at))}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{String(u.username ?? "")}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{formatMoney(w.amount as number)}</div>
                      <div style={{ fontSize: 11, color: "var(--success)" }}>Net: {formatMoney(w.net_amount as number)}</div>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--primary)" }}>
                        {String(w.payout_method).toUpperCase()}: {String(w.payout_destination_ref ?? "-")}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </AdminPageFrame>
  );
}
