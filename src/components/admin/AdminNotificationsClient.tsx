"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";
import { formatDateTime } from "@/lib/format";
import type { NotificationRow } from "@/lib/types";

export function AdminNotificationsClient({
  users,
  notifications,
}: {
  users: Array<{ id: string; username: string; phone: string }>;
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const [recipient, setRecipient] = useState("all");
  const [type, setType] = useState("info");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const resp = await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient,
        type,
        title,
        message,
        link_url: linkUrl,
      }),
    });
    const res = await resp.json();
    setSending(false);
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) {
      setTitle("");
      setMessage("");
      setLinkUrl("");
      router.refresh();
    }
  }

  return (
    <>
      <div className="data-table-wrap" style={{ padding: 24, marginBottom: 25, maxWidth: 700 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
          Dispatch In-App Notification / Broadcast
        </h3>
        <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 18 }}>
          Sends in-app alert badges and messages directly to customers&apos; notification centers.
        </p>

        <form onSubmit={submit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="form-label">Target Audience</label>
              <select value={recipient} onChange={(e) => setRecipient(e.target.value)} className="form-input">
                <option value="all">📢 Global Broadcast (All Users)</option>
                {users.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    👤 {u.username} ({u.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Alert Tone / Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="form-input">
                <option value="info">ℹ️ Information</option>
                <option value="success">✅ Success</option>
                <option value="warning">⚠️ Warning</option>
                <option value="alert">🚨 Critical Alert</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notification Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="form-input" placeholder="e.g. 🚀 Special Weekend AI Credit Drop" required />
          </div>
          <div className="form-group">
            <label className="form-label">Message Content *</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="form-input" rows={3} placeholder="Enter announcement text..." required />
          </div>
          <div className="form-group">
            <label className="form-label">Action Link URL (Optional)</label>
            <input type="text" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className="form-input" placeholder="e.g. /products or /recharge" />
          </div>
          <button type="submit" disabled={sending} className="btn-action btn-action-primary" style={{ padding: "11px 22px" }}>
            <Icon name="send" size={14} /> {sending ? "Sending..." : "Dispatch Notification"}
          </button>
        </form>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Recent Broadcasts ({notifications.length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Recipient</th>
              <th>Tone</th>
              <th>Title &amp; Message</th>
              <th>Target Link</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map((n) => (
              <tr key={n.id}>
                <td>
                  <strong>{n.user_id ? n.target_username || `User #${n.user_id}` : "📢 Global Broadcast"}</strong>
                </td>
                <td>
                  <span className={`status-pill ${n.type === "success" ? "status-active" : n.type === "alert" ? "status-rejected" : "status-pending"}`}>
                    {n.type}
                  </span>
                </td>
                <td>
                  <strong>{n.title}</strong>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.4, marginTop: 2, maxWidth: 380 }}>
                    {n.message}
                  </div>
                </td>
                <td><span style={{ fontFamily: "monospace", color: "var(--primary)", fontSize: 11 }}>{n.link_url || "-"}</span></td>
                <td><span style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDateTime(n.created_at)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
