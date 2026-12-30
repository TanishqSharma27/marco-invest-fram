import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminDailyIncomeRetryButton } from "@/components/admin/AdminDailyIncomeClient";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDailyIncomePage() {
  const db = createServiceSupabaseRaw();
  const nowIso = new Date().toISOString();

  const [
    { data: cronStatus },
    { data: runs },
    { data: errors },
    { count: pendingDueCount },
    { data: recentLedger },
    { data: allRunsAgg },
  ] = await Promise.all([
    db.rpc("get_daily_income_cron_status"),
    db.from("daily_income_runs").select("*").order("started_at", { ascending: false }).limit(20),
    db.from("daily_income_run_errors").select("*").order("created_at", { ascending: false }).limit(30),
    db
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .not("next_income_at", "is", null)
      .lte("next_income_at", nowIso),
    db
      .from("wallet_ledger")
      .select("id, user_id, amount, description, reference_id, created_at, profiles(username)")
      .eq("entry_type", "daily_income")
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("daily_income_runs")
      .select("subscriptions_processed, credits_succeeded, credits_failed, total_amount_credited, status, finished_at"),
  ]);

  const agg = (allRunsAgg ?? []).reduce(
    (acc: { processed: number; succeeded: number; failed: number; credited: number }, r: Record<string, unknown>) => ({
      processed: acc.processed + Number(r.subscriptions_processed ?? 0),
      succeeded: acc.succeeded + Number(r.credits_succeeded ?? 0),
      failed: acc.failed + Number(r.credits_failed ?? 0),
      credited: acc.credited + Number(r.total_amount_credited ?? 0),
    }),
    { processed: 0, succeeded: 0, failed: 0, credited: 0 }
  );

  const cron = (cronStatus ?? {}) as {
    scheduled?: boolean;
    schedule?: string;
    active?: boolean;
    last_run?: { status?: string; start_time?: string; end_time?: string; return_message?: string } | null;
  };
  const lastSuccessRun = (runs ?? []).find((r: Record<string, unknown>) => r.status === "completed");
  const nextScheduledIso = new Date(Math.ceil(new Date(nowIso).getTime() / 60000) * 60000).toISOString();

  return (
    <AdminPageFrame title="Daily Income Monitor">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div>
          <span className={`status-pill ${cron.scheduled && cron.active ? "status-active" : "status-rejected"}`}>
            ● Cron: {cron.scheduled && cron.active ? `Active (${cron.schedule})` : "Not Scheduled"}
          </span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: 12 }}>
            Next run: <strong style={{ color: "#fff" }}>{formatDateTime(nextScheduledIso)}</strong>
          </span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: 12 }}>
            Last cron tick:{" "}
            <strong style={{ color: cron.last_run?.status === "succeeded" ? "var(--primary)" : "var(--warning)" }}>
              {cron.last_run?.start_time ? formatDateTime(cron.last_run.start_time) : "—"} ({cron.last_run?.status ?? "none"})
            </strong>
          </span>
        </div>
        <AdminDailyIncomeRetryButton />
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Pending Due Subscriptions</span>
            <div className="stat-val" style={{ color: (pendingDueCount ?? 0) > 0 ? "var(--warning)" : "var(--primary)" }}>
              {pendingDueCount ?? 0}
            </div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Eligible right now</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Total Subscriptions Processed</span>
            <div className="stat-val">{agg.processed.toLocaleString("en-IN")}</div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Across all runs</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Successful Credits</span>
            <div className="stat-val" style={{ color: "var(--primary)" }}>{agg.succeeded.toLocaleString("en-IN")}</div>
            <span style={{ fontSize: 11, color: "var(--success)" }}>{formatMoney(agg.credited)} total</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <span className="stat-lbl">Failed Credits</span>
            <div className="stat-val" style={{ color: agg.failed > 0 ? "var(--error)" : "#fff" }}>
              {agg.failed.toLocaleString("en-IN")}
            </div>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
              Last success: {lastSuccessRun?.finished_at ? formatDateTime(String(lastSuccessRun.finished_at)) : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Recent Scheduler Executions ({(runs ?? []).length})</div>
        </div>
        {!runs || runs.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No recorded execution runs yet.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Started</th>
                <th>Trigger</th>
                <th>Status</th>
                <th>Processed</th>
                <th>Succeeded</th>
                <th>Failed</th>
                <th>Amount Credited</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r: Record<string, unknown>) => (
                <tr key={String(r.id)}>
                  <td><span style={{ fontSize: 12 }}>{formatDateTime(String(r.started_at))}</span></td>
                  <td><span className="status-pill status-active">{String(r.trigger_source)}</span></td>
                  <td>
                    <span className={`status-pill ${r.status === "completed" ? "status-approved" : r.status === "completed_with_errors" ? "status-pending" : "status-rejected"}`}>
                      ● {String(r.status).replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{Number(r.subscriptions_processed ?? 0)}</td>
                  <td style={{ color: "var(--primary)", fontWeight: 700 }}>{Number(r.credits_succeeded ?? 0)}</td>
                  <td style={{ color: Number(r.credits_failed ?? 0) > 0 ? "var(--error)" : "var(--text-muted)", fontWeight: 700 }}>
                    {Number(r.credits_failed ?? 0)}
                  </td>
                  <td style={{ fontWeight: 700 }}>{formatMoney(Number(r.total_amount_credited ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Recent Daily Income Ledger Credits ({(recentLedger ?? []).length})</div>
        </div>
        {!recentLedger || recentLedger.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No daily income credits issued yet.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Subscription Ref</th>
              </tr>
            </thead>
            <tbody>
              {recentLedger.map((l: Record<string, unknown>) => {
                const u = (l.profiles ?? {}) as { username?: string };
                return (
                  <tr key={String(l.id)}>
                    <td><span style={{ fontSize: 12 }}>{formatDateTime(String(l.created_at))}</span></td>
                    <td><strong>{u.username ?? String(l.user_id).slice(0, 8)}</strong></td>
                    <td style={{ color: "var(--primary)", fontWeight: 800 }}>+{formatMoney(Number(l.amount ?? 0))}</td>
                    <td style={{ fontSize: 12 }}>{String(l.description ?? "")}</td>
                    <td><span style={{ fontFamily: "monospace", fontSize: 11 }}>{String(l.reference_id ?? "—")}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Failed Execution Error Log ({(errors ?? []).length})</div>
        </div>
        {!errors || errors.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            ✓ No failed daily income errors recorded.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Subscription ID</th>
                <th>Cycle</th>
                <th>Error Details</th>
              </tr>
            </thead>
            <tbody>
              {errors.map((e: Record<string, unknown>) => (
                <tr key={String(e.id)}>
                  <td><span style={{ fontSize: 12 }}>{formatDateTime(String(e.created_at))}</span></td>
                  <td><span style={{ fontFamily: "monospace", fontSize: 11 }}>{String(e.subscription_id ?? "—")}</span></td>
                  <td>{e.cycle_number ? `#${String(e.cycle_number)}` : "—"}</td>
                  <td style={{ color: "var(--error)", fontSize: 12 }}>{String(e.error_message ?? "")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminPageFrame>
  );
}
