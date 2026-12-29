import Link from "next/link";
import { AdminPageFrame } from "@/components/AdminPageFrame";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { TransactionRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const TYPES = [
  { key: "all", label: "All Transactions" },
  { key: "recharge", label: "Recharges" },
  { key: "subscription_purchase", label: "Subscriptions" },
  { key: "daily_income", label: "Daily Income" },
  { key: "lucky_spin", label: "Lucky Spin" },
  { key: "referral_bonus", label: "Referrals" },
  { key: "withdrawal_deduction", label: "Withdrawals" },
  { key: "admin_adjustment", label: "Admin Adjustments" },
];

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const sp = await searchParams;
  const typeFilter = sp.type ?? "all";
  const db = createServiceSupabase();

  let query = db
    .from("wallet_ledger")
    .select("*, profiles(username)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (typeFilter !== "all") {
    query = query.eq("entry_type", typeFilter);
  }

  const { data } = await query;
  const transactions: TransactionRow[] = (data ?? []).map((t: Record<string, unknown>) => ({
    id: String(t.id),
    transaction_number: String(t.idempotency_key ?? ""),
    user_id: String(t.user_id),
    type: String(t.entry_type ?? ""),
    direction: String(t.direction ?? "credit"),
    amount: Number(t.amount ?? 0),
    balance_before: Number(t.balance_before ?? 0),
    balance_after: Number(t.balance_after ?? 0),
    description: String(t.description ?? ""),
    reference_id: (t.reference_id as string | null) ?? null,
    created_at: String(t.created_at),
    username: (t.profiles as { username?: string } | null)?.username ?? "",
    phone: "",
  }));

  return (
    <AdminPageFrame title="Transaction Audit Logs">
      <div style={{ display: "flex", gap: 8, marginBottom: 20, overflowX: "auto" }}>
        {TYPES.map((t) => (
          <Link
            key={t.key}
            href={`/admin/transactions?type=${t.key}`}
            className={`cat-tab ${typeFilter === t.key ? "active" : ""}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Financial Audit Trail (Last 100 Transactions)</div>
        </div>
        {transactions.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No transactions found under this filter.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Balance Before</th>
                <th>Balance After</th>
                <th>Description</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => {
                const isCredit = t.direction === "credit";
                return (
                  <tr key={t.id}>
                    <td><span style={{ fontFamily: "monospace", color: "var(--primary)", fontWeight: 700 }}>{t.transaction_number}</span></td>
                    <td><strong>{t.username}</strong></td>
                    <td><span className="status-pill status-active">{t.type}</span></td>
                    <td>
                      <strong style={{ color: isCredit ? "var(--success)" : "var(--error)", fontFamily: "var(--font-heading), sans-serif", fontSize: 14 }}>
                        {isCredit ? "+" : "-"}
                        {formatMoney(t.amount)}
                      </strong>
                    </td>
                    <td>{formatMoney(t.balance_before)}</td>
                    <td><strong>{formatMoney(t.balance_after)}</strong></td>
                    <td style={{ maxWidth: 220, fontSize: 12, color: "var(--text-secondary)" }}>{t.description}</td>
                    <td><span style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDateTime(t.created_at)}</span></td>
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
