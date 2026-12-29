"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatDateTime } from "@/lib/format";
import type { SupportTicketRow } from "@/lib/types";

export function AdminSupportClient({ tickets }: { tickets: SupportTicketRow[] }) {
  const router = useRouter();
  const [replyTicket, setReplyTicket] = useState<SupportTicketRow | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyTicket) return;
    setSaving(true);
    const resp = await fetch("/api/admin/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reply", id: replyTicket.id, admin_reply: replyText }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) {
      setReplyTicket(null);
      setReplyText("");
      router.refresh();
    }
  }

  async function closeTicket(id: string) {
    const resp = await fetch("/api/admin/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "close", id }),
    });
    const res = await resp.json();
    showToast(res.message || "Closed", res.ok ? "info" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <>
      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Customer Inquiries &amp; Helpdesk Tickets ({tickets.length})</div>
        </div>
        {tickets.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
            No customer inquiries have been submitted.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ticket Ref</th>
                <th>Customer</th>
                <th>Category &amp; Subject</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const pill =
                  t.status === "answered"
                    ? "status-approved"
                    : t.status === "closed"
                    ? "status-rejected"
                    : "status-pending";
                return (
                  <tr key={t.id}>
                    <td><span style={{ fontFamily: "monospace", color: "var(--primary)", fontWeight: 700 }}>{t.ticket_number}</span></td>
                    <td>
                      <strong>{t.username}</strong>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{t.phone}</div>
                    </td>
                    <td>
                      <span style={{ fontSize: 10, color: "var(--primary)", fontWeight: 700 }}>{t.category}</span>
                      <div style={{ fontWeight: 700 }}>{t.subject}</div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4, maxWidth: 320, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>
                        {t.message}
                      </div>
                      {t.admin_reply && (
                        <div style={{ marginTop: 6, background: "rgba(43,251,118,0.08)", padding: "6px 10px", borderRadius: 6, fontSize: 11, color: "var(--primary)" }}>
                          <strong>Reply:</strong> {t.admin_reply}
                        </div>
                      )}
                    </td>
                    <td><span className={`status-pill ${pill}`}>● {t.status}</span></td>
                    <td><span style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDateTime(t.created_at)}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTicket(t);
                            setReplyText(t.admin_reply ?? "");
                          }}
                          className="btn-action btn-action-primary"
                          style={{ padding: "4px 8px" }}
                        >
                          Reply
                        </button>
                        {t.status !== "closed" && (
                          <button
                            type="button"
                            onClick={() => closeTicket(t.id)}
                            className="btn-action btn-action-reject"
                            style={{ padding: "4px 8px" }}
                          >
                            Close
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {replyTicket && (
        <div
          style={{
            display: "flex",
            position: "fixed",
            inset: 0,
            background: "rgba(4,10,6,0.85)",
            backdropFilter: "blur(10px)",
            zIndex: 1000,
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-glow)", borderRadius: 16, maxWidth: 480, width: "100%", padding: 25 }}>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
              Reply to Ticket #{replyTicket.ticket_number}
            </h3>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
              Subject: {replyTicket.subject}
            </p>
            <form onSubmit={sendReply}>
              <div className="form-group">
                <label className="form-label">Official Support Message</label>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="form-input"
                  rows={4}
                  placeholder="Type your response here..."
                  required
                />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "10px 18px", flex: 1 }}>
                  {saving ? "Sending..." : "Send Response to Customer"}
                </button>
                <button type="button" onClick={() => setReplyTicket(null)} className="btn-action btn-action-reject" style={{ padding: "10px 14px" }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
