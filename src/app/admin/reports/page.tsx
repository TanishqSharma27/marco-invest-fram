import { AdminPageFrame } from "@/components/AdminPageFrame";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TABLES = [
  { table: "profiles", desc: "Customer Profiles (linked to auth.users)" },
  { table: "admin_memberships", desc: "Admin Operators & RBAC Roles" },
  { table: "admin_audit_logs", desc: "Append-Only Admin Action Audit Logs" },
  { table: "ai_categories", desc: "AI Categories" },
  { table: "ai_products", desc: "AI Tools / Modules" },
  { table: "subscriptions", desc: "Customer Subscriptions" },
  { table: "daily_income_runs", desc: "Scheduled Daily Income Execution Runs" },
  { table: "orders", desc: "Order Records" },
  { table: "payments", desc: "UPI Payments & Screenshot Proofs" },
  { table: "withdrawal_requests", desc: "Payout Requests" },
  { table: "wallet_accounts", desc: "Customer Wallet Balances & AI Credits" },
  { table: "wallet_ledger", desc: "Financial Audit Ledger" },
  { table: "notifications", desc: "Dispatched Notifications" },
  { table: "support_tickets", desc: "Customer Support Tickets" },
  { table: "public_settings", desc: "Public Website Settings" },
  { table: "private_settings", desc: "Private Payment / UPI Settings" },
];

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; type?: string; from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const userFilter = (sp.user ?? "").trim();
  const typeFilter = (sp.type ?? "").trim();
  const fromDate = (sp.from ?? "").trim();
  const toDate = (sp.to ?? "").trim();

  const db = createServiceSupabase();
  const dbRaw = createServiceSupabaseRaw();

  const [
    { data: wallets },
    { data: approvedDeposits },
    { data: approvedWithdrawals },
    { data: incomeCredits },
    { data: profiles },
    stats,
  ] = await Promise.all([
    db.from("wallet_accounts").select("available_balance"),
    db.from("payments").select("amount").eq("verification_status", "approved"),
    db.from("withdrawal_requests").select("amount").in("status", ["approved", "processed"]),
    db.from("wallet_ledger").select("amount, entry_type").eq("direction", "credit").in("entry_type", ["daily_income", "referral_bonus", "lucky_spin"]),
    db.from("profiles").select("id, username"),
    Promise.all(
      TABLES.map(async (t) => {
        const { count, error } = await dbRaw.from(t.table).select("*", { count: "exact", head: true });
        return {
          ...t,
          count: error ? `Error: ${error.message}` : (count ?? 0),
          healthy: !error,
        };
      })
    ),
  ]);

  const totalWalletBalances = (wallets ?? []).reduce((s, r) => s + Number(r.available_balance ?? 0), 0);
  const totalDeposits = (approvedDeposits ?? []).reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const totalWithdrawals = (approvedWithdrawals ?? []).reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const dailyIncomeCredited = (incomeCredits ?? [])
    .filter((r) => r.entry_type === "daily_income")
    .reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const totalIncomeHistorical = (incomeCredits ?? []).reduce((s, r) => s + Number(r.amount ?? 0), 0);

  let ledgerQuery = db
    .from("wallet_ledger")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (typeFilter) ledgerQuery = ledgerQuery.eq("entry_type", typeFilter);
  if (fromDate) ledgerQuery = ledgerQuery.gte("created_at", `${fromDate}T00:00:00.000Z`);
  if (toDate) ledgerQuery = ledgerQuery.lte("created_at", `${toDate}T23:59:59.999Z`);
  if (userFilter) {
    const matchedIds = (profiles ?? [])
      .filter((p) => p.username.toLowerCase().includes(userFilter.toLowerCase()) || p.id.toLowerCase().includes(userFilter.toLowerCase()))
      .map((p) => p.id);
    if (matchedIds.length > 0) ledgerQuery = ledgerQuery.in("user_id", matchedIds);
    else ledgerQuery = ledgerQuery.eq("user_id", "00000000-0000-0000-0000-000000000000");
  }

  const { data: ledgerRows } = await ledgerQuery;
  const nameMap = new Map<string, string>();
  for (const p of profiles ?? []) nameMap.set(p.id, p.username);

  return (
    <AdminPageFrame title="Financial Reports & Database Health">
      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Total Wallet Balances</span>
            <div className="stat-val" style={{ color: "var(--primary)" }}>{formatMoney(totalWalletBalances)}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Approved Deposits</span>
            <div className="stat-val">{formatMoney(totalDeposits)}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Approved / Paid Withdrawals</span>
            <div className="stat-val" style={{ color: "var(--warning)" }}>{formatMoney(totalWithdrawals)}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Daily Income Credited</span>
            <div className="stat-val" style={{ color: "var(--success)" }}>{formatMoney(dailyIncomeCredited)}</div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              All income (incl. ref/spin): {formatMoney(totalIncomeHistorical)}
            </span>
          </div>
        </div>
      </div>

      <div className="data-table-wrap">
        <div className="table-header" style={{ flexWrap: "wrap" }}>
          <div>
            <div className="table-title">Recent Wallet Ledger Transactions ({(ledgerRows ?? []).length})</div>
          </div>
          <form method="GET" action="/admin/reports" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="text" name="user" defaultValue={userFilter} className="form-input" placeholder="User or ID..." style={{ width: 140, padding: "8px 10px" }} />
            <select name="type" defaultValue={typeFilter} className="form-input" style={{ width: 165, padding: "8px 10px" }}>
              <option value="">All Types</option>
              <option value="recharge">Recharge</option>
              <option value="daily_income">Daily Income</option>
              <option value="subscription_purchase">Subscription Purchase</option>
              <option value="referral_bonus">Referral Bonus</option>
              <option value="lucky_spin">Lucky Spin</option>
              <option value="withdrawal_deduction">Withdrawal Deduction</option>
              <option value="withdrawal_refund">Withdrawal Refund</option>
              <option value="admin_adjustment">Admin Adjustment</option>
            </select>
            <input type="date" name="from" defaultValue={fromDate} className="form-input" style={{ width: 140, padding: "8px 10px" }} />
            <input type="date" name="to" defaultValue={toDate} className="form-input" style={{ width: 140, padding: "8px 10px" }} />
            <button type="submit" className="btn-action btn-action-primary" style={{ padding: "8px 14px" }}>
              Filter
            </button>
          </form>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Before → After</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {(ledgerRows ?? []).map((tx) => (
              <tr key={tx.id}>
                <td><span style={{ fontSize: 11.5 }}>{formatDateTime(tx.created_at)}</span></td>
                <td><strong>{nameMap.get(tx.user_id) ?? tx.user_id.slice(0, 8)}</strong></td>
                <td><span className="status-pill status-active">{tx.entry_type.replace(/_/g, " ")}</span></td>
                <td style={{ fontWeight: 800, color: tx.direction === "credit" ? "var(--primary)" : "var(--error)" }}>
                  {tx.direction === "credit" ? "+" : "-"}{formatMoney(Number(tx.amount))}
                </td>
                <td style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                  {formatMoney(Number(tx.balance_before))} → {formatMoney(Number(tx.balance_after))}
                </td>
                <td style={{ fontSize: 12 }}>{tx.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
