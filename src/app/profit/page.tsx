import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { TransactionRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED = [
  "all",
  "daily_income",
  "recharge",
  "subscription_purchase",
  "referral_bonus",
  "withdrawal_deduction",
  "lucky_spin",
];

export default async function ProfitPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await requireUser("/profit");
  const sp = await searchParams;
  const filter = ALLOWED.includes(sp.type ?? "all") ? sp.type ?? "all" : "all";
  const db = createServiceSupabase();

  let txQuery = db
    .from("wallet_ledger")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);

  if (filter !== "all") {
    txQuery = txQuery.eq("entry_type", filter);
  }

  const [{ data: txData }, { data: dailyData }, { data: refData }] = await Promise.all([
    txQuery,
    db
      .from("wallet_ledger")
      .select("amount")
      .eq("user_id", user.id)
      .eq("entry_type", "daily_income")
      .eq("direction", "credit"),
    db
      .from("wallet_ledger")
      .select("amount")
      .eq("user_id", user.id)
      .eq("entry_type", "referral_bonus")
      .eq("direction", "credit"),
  ]);

  const transactions: TransactionRow[] = (txData ?? []).map((r) => ({
    id: r.id,
    transaction_number: r.idempotency_key,
    user_id: r.user_id,
    type: r.entry_type,
    direction: r.direction,
    amount: Number(r.amount),
    balance_before: Number(r.balance_before),
    balance_after: Number(r.balance_after),
    description: r.description,
    reference_id: r.reference_id,
    created_at: r.created_at,
  }));
  const dailyTotal = (dailyData ?? []).reduce((s, r) => s + Number(r.amount), 0);
  const refTotal = (refData ?? []).reduce((s, r) => s + Number(r.amount), 0);

  const pills = [
    { key: "all", label: "All" },
    { key: "daily_income", label: "Daily Income" },
    { key: "recharge", label: "Recharge" },
    { key: "subscription_purchase", label: "Plans" },
    { key: "referral_bonus", label: "Referrals" },
    { key: "lucky_spin", label: "Lucky Spin" },
    { key: "withdrawal_deduction", label: "Withdrawals" },
  ];

  return (
    <AppShell hideHeader isLoggedIn>
      <div className="hero">
        <div className="top">
          <Link href="/profile" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Profit &amp; Transactions</span>
          <Link href="/my-modules" className="top__share" aria-label="My Orders">
            <Icon name="cpu" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Total Cumulative Earnings
          </div>
          <div className="hero__v">{formatMoney(user.total_earnings)}</div>
        </div>
      </div>

      <div className="sum-card-3">
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="credit-card" size={17} />
          </div>
          <div className="sum-v">{formatMoney(user.balance)}</div>
          <div className="sum-k">Wallet Balance</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="trending-up" size={17} />
          </div>
          <div className="sum-v" style={{ color: "var(--primary)" }}>
            {formatMoney(dailyTotal)}
          </div>
          <div className="sum-k">Daily AI Payouts</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="users" size={17} />
          </div>
          <div className="sum-v" style={{ color: "var(--success)" }}>
            {formatMoney(refTotal)}
          </div>
          <div className="sum-k">Team Rewards</div>
        </div>
      </div>

      <div className="content" style={{ paddingBottom: 36 }}>
        <div className="category-tabs" style={{ marginTop: 14 }}>
          {pills.map((p) => (
            <Link
              key={p.key}
              href={`/profit?type=${p.key}`}
              className={`cat-tab ${filter === p.key ? "active" : ""}`}
            >
              {p.label}
            </Link>
          ))}
        </div>

        {transactions.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "34px 20px" }}>
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              No transaction entries found under this category.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {transactions.map((t) => {
              const isCredit = t.direction === "credit";
              return (
                <div className="ai-card" key={t.id} style={{ marginTop: 0, padding: "14px 16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff" }}>
                        {t.description || t.type.replace(/_/g, " ")}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>
                        {t.transaction_number} • {formatDateTime(t.created_at)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div
                        style={{
                          fontFamily: "var(--font-heading), sans-serif",
                          fontSize: 16,
                          fontWeight: 800,
                          color: isCredit ? "var(--success)" : "var(--error)",
                        }}
                      >
                        {isCredit ? "+" : "-"}
                        {formatMoney(t.amount)}
                      </div>
                      <div style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                        Bal: {formatMoney(t.balance_after)}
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
