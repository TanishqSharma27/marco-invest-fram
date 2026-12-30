import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageFrame } from "@/components/AdminPageFrame";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = createServiceSupabase();

  const [
    { data: profile },
    { data: wallet },
    { data: subs },
    { data: ledger },
    { data: referrals },
    authUserRes,
  ] = await Promise.all([
    db.from("profiles").select("*").eq("id", id).maybeSingle(),
    db.from("wallet_accounts").select("*").eq("user_id", id).maybeSingle(),
    db.from("subscriptions").select("*, ai_products(name, product_code)").eq("user_id", id).order("created_at", { ascending: false }),
    db.from("wallet_ledger").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(50),
    db.from("profiles").select("id, username, status, created_at").eq("referred_by", id).order("created_at", { ascending: false }),
    db.auth.admin.getUserById(id),
  ]);

  if (!profile) notFound();

  const extra = profile as unknown as { phone?: string | null; vip_level?: string | null };
  const email = authUserRes.data?.user?.email ?? "—";

  return (
    <AdminPageFrame title={`User Detail: ${profile.username}`}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/users" className="btn-action btn-action-primary">
          ← Back to Users
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Profile</span>
            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>{profile.username}</div>
            <div style={{ fontSize: 12, color: "var(--primary)" }}>{email}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace", marginTop: 4 }}>{profile.id}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Wallet Balance</span>
            <div className="stat-val" style={{ color: "var(--primary)" }}>{formatMoney(Number(wallet?.available_balance ?? 0))}</div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              AI Credits: {Number(wallet?.ai_credits ?? 0).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Status &amp; Joined</span>
            <div style={{ marginTop: 6 }}>
              <span className={`status-pill ${profile.status === "active" ? "status-active" : "status-rejected"}`}>
                ● {profile.status}
              </span>
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
              {formatDateTime(profile.created_at)}
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Referrals</span>
            <div className="stat-val">{(referrals ?? []).length}</div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              Code: {profile.referral_code} {extra.phone ? `• ${extra.phone}` : ""}
            </span>
          </div>
        </div>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Subscriptions ({(subs ?? []).length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Plan</th>
              <th>Purchased</th>
              <th>Daily / Limit</th>
              <th>Credited / Remaining</th>
              <th>Next Due</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(subs ?? []).map((s: Record<string, unknown>) => {
              const collected = Number(s.income_collected ?? 0);
              const totalLimit = Number(s.total_income ?? 0);
              const remaining = Math.max(0, totalLimit - collected);
              const prod = (s.ai_products ?? {}) as { name?: string };
              return (
                <tr key={String(s.id)}>
                  <td style={{ fontFamily: "monospace", fontSize: 11 }}>{String(s.subscription_code)}</td>
                  <td><strong>{prod.name ?? "—"}</strong></td>
                  <td style={{ fontSize: 11.5 }}>{formatDateTime(String(s.starts_at))}</td>
                  <td>
                    <span style={{ color: "var(--primary)", fontWeight: 700 }}>{formatMoney(Number(s.daily_income ?? 0))}</span>
                    <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Limit: {formatMoney(totalLimit)}</div>
                  </td>
                  <td>
                    {formatMoney(collected)}
                    <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>Rem: {formatMoney(remaining)}</div>
                  </td>
                  <td style={{ fontSize: 11.5 }}>{s.next_income_at ? formatDateTime(String(s.next_income_at)) : "—"}</td>
                  <td>
                    <span className={`status-pill ${s.status === "active" ? "status-active" : "status-rejected"}`}>
                      ● {String(s.status)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Recent Wallet Transactions ({(ledger ?? []).length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Before → After</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {(ledger ?? []).map((tx) => (
              <tr key={tx.id}>
                <td style={{ fontSize: 11.5 }}>{formatDateTime(tx.created_at)}</td>
                <td><span className="status-pill status-active">{tx.entry_type.replace(/_/g, " ")}</span></td>
                <td style={{ fontWeight: 800, color: tx.direction === "credit" ? "var(--primary)" : "var(--error)" }}>
                  {tx.direction === "credit" ? "+" : "-"}{formatMoney(Number(tx.amount))}
                </td>
                <td style={{ fontSize: 11.5 }}>{formatMoney(Number(tx.balance_before))} → {formatMoney(Number(tx.balance_after))}</td>
                <td style={{ fontSize: 12 }}>{tx.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPageFrame>
  );
}
