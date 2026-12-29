import { AdminPageFrame } from "@/components/AdminPageFrame";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TABLES = [
  { table: "profiles", desc: "Customer Profiles (linked to auth.users)" },
  { table: "admin_memberships", desc: "Admin Operators & RBAC Roles" },
  { table: "admin_audit_logs", desc: "Admin Action Audit Logs" },
  { table: "ai_categories", desc: "AI Categories" },
  { table: "ai_products", desc: "AI Tools / Modules" },
  { table: "subscriptions", desc: "Customer Subscriptions" },
  { table: "orders", desc: "Order Records" },
  { table: "payments", desc: "UPI Payments & UTR Records" },
  { table: "withdrawal_requests", desc: "Payout Requests" },
  { table: "wallet_accounts", desc: "Customer Wallet Balances & AI Credits" },
  { table: "wallet_ledger", desc: "Financial Audit Ledger" },
  { table: "notifications", desc: "Dispatched Notifications" },
  { table: "notification_reads", desc: "Individual Read States" },
  { table: "support_tickets", desc: "Customer Support Tickets" },
  { table: "support_messages", desc: "Support Conversation Messages" },
  { table: "public_settings", desc: "Public Website Settings" },
  { table: "private_settings", desc: "Private Payment / UPI Settings" },
];

export default async function AdminReportsPage() {
  const db = createServiceSupabaseRaw();
  const stats = await Promise.all(
    TABLES.map(async (t) => {
      const { count, error } = await db.from(t.table).select("*", { count: "exact", head: true });
      return {
        ...t,
        count: error ? `Error: ${error.message}` : (count ?? 0),
        healthy: !error,
      };
    })
  );

  return (
    <AdminPageFrame title="Database Reports">
      <div className="data-table-wrap">
        <div className="table-header">
          <div>
            <div className="table-title">System Database Schema &amp; Row Counts</div>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Real-time metrics from Supabase PostgreSQL database
            </span>
          </div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Table Name</th>
              <th>Description</th>
              <th>Records Count</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((stat) => (
              <tr key={stat.table}>
                <td><strong style={{ color: "var(--primary)", fontFamily: "monospace" }}>{stat.table}</strong></td>
                <td>{stat.desc}</td>
                <td>
                  <strong style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15 }}>
                    {typeof stat.count === "number" ? stat.count.toLocaleString("en-IN") : stat.count}
                  </strong>
                </td>
                <td>
                  <span className={`status-pill ${stat.healthy ? "status-active" : "status-rejected"}`}>
                    ● {stat.healthy ? "Healthy" : "Error"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPageFrame>
  );
}
