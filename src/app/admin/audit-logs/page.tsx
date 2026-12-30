import { AdminPageFrame } from "@/components/AdminPageFrame";
import { formatDateTime } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const sp = await searchParams;
  const actionFilter = (sp.action ?? "").trim();
  const db = createServiceSupabase();

  let query = db
    .from("admin_audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(150);
  if (actionFilter) {
    query = query.ilike("action", `%${actionFilter}%`);
  }

  const [{ data: logs }, { data: profiles }] = await Promise.all([
    query,
    db.from("profiles").select("id, username"),
  ]);

  const nameMap = new Map<string, string>();
  for (const p of profiles ?? []) nameMap.set(p.id, p.username);

  return (
    <AdminPageFrame title="Admin Activity & Audit Logs">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <form method="GET" action="/admin/audit-logs" style={{ display: "flex", gap: 10, maxWidth: 420, width: "100%" }}>
          <input
            type="text"
            name="action"
            defaultValue={actionFilter}
            className="form-input"
            placeholder="Filter by action (e.g. payment, withdrawal, product, user)..."
          />
          <button type="submit" className="btn-action btn-action-primary" style={{ padding: "10px 16px" }}>
            Filter
          </button>
        </form>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Append-only audit trail</span>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Audit Records ({(logs ?? []).length})</div>
        </div>
        {!logs || logs.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No audit log entries match this filter.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details / Reason</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td><span style={{ fontSize: 12, whiteSpace: "nowrap" }}>{formatDateTime(log.created_at)}</span></td>
                  <td>
                    <strong>{log.actor_id ? nameMap.get(log.actor_id) ?? log.actor_id.slice(0, 8) : "System"}</strong>
                  </td>
                  <td>
                    <span className="status-pill status-active" style={{ fontFamily: "monospace" }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <span style={{ color: "var(--primary)", fontFamily: "monospace" }}>{log.target_table}</span>
                    <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "monospace" }}>
                      {String(log.target_id ?? "").slice(0, 24)}
                    </div>
                  </td>
                  <td style={{ fontSize: 11, color: "var(--text-secondary)", maxWidth: 340 }}>
                    <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "monospace", fontSize: 10.5 }}>
                      {JSON.stringify(log.metadata ?? {}, null, 0)}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminPageFrame>
  );
}
