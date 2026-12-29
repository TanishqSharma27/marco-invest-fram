"use client";

import { useState } from "react";
import { showToast } from "@/components/Toast";

export function AdminSettingsClient({ initial }: { initial: Record<string, string> }) {
  const [form, setForm] = useState({
    site_name: initial.site_name ?? "Marco AI Tools",
    site_domain: initial.site_domain ?? "ai-tool.marcoinvestfam.in",
    site_tagline: initial.site_tagline ?? "Your AI. Your Tools. Your Growth.",
    currency_symbol: initial.currency_symbol ?? "₹",
    min_withdrawal: initial.min_withdrawal ?? "120",
    withdrawal_fee_pct: initial.withdrawal_fee_pct ?? "10",
    support_telegram: initial.support_telegram ?? "https://t.me/Marco_AI_Support",
    support_email: initial.support_email ?? "support@marcoinvestfam.in",
    notice_popup_enabled: initial.notice_popup_enabled === "1" ? "1" : "0",
    notice_popup_title: initial.notice_popup_title ?? "Welcome To Marco AI Tools",
    notice_popup_content: initial.notice_popup_content ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const resp = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group: "general", settings: form }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Saved", res.ok ? "success" : "error");
  }

  return (
    <div style={{ maxWidth: 740 }}>
      <div className="data-table-wrap" style={{ padding: 26 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
          Platform Branding &amp; Configuration
        </h3>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 24 }}>
          Global branding parameters and operational rules.
        </p>

        <form onSubmit={save}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label className="form-label">Platform Name</label>
              <input type="text" value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Official Domain</label>
              <input type="text" value={form.site_domain} onChange={(e) => setForm({ ...form, site_domain: e.target.value })} className="form-input" required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Tagline</label>
            <input type="text" value={form.site_tagline} onChange={(e) => setForm({ ...form, site_tagline: e.target.value })} className="form-input" required />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div>
              <label className="form-label">Currency Symbol</label>
              <input type="text" value={form.currency_symbol} onChange={(e) => setForm({ ...form, currency_symbol: e.target.value })} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Min Withdrawal (INR)</label>
              <input type="number" value={form.min_withdrawal} onChange={(e) => setForm({ ...form, min_withdrawal: e.target.value })} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Withdrawal Fee (%)</label>
              <input type="number" value={form.withdrawal_fee_pct} onChange={(e) => setForm({ ...form, withdrawal_fee_pct: e.target.value })} className="form-input" step="0.5" required />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div>
              <label className="form-label">Official Support Telegram</label>
              <input type="text" value={form.support_telegram} onChange={(e) => setForm({ ...form, support_telegram: e.target.value })} className="form-input" />
            </div>
            <div>
              <label className="form-label">Support Email</label>
              <input type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} className="form-input" />
            </div>
          </div>

          <h4 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, margin: "24px 0 12px", paddingTop: 16, borderTop: "1px solid var(--border-color)" }}>
            Homepage Announcement Modal
          </h4>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={form.notice_popup_enabled === "1"}
                onChange={(e) => setForm({ ...form, notice_popup_enabled: e.target.checked ? "1" : "0" })}
                style={{ accentColor: "var(--primary)" }}
              />
              <span>Enable Announcement Popup on Homepage</span>
            </label>
          </div>

          <div className="form-group">
            <label className="form-label">Announcement Heading</label>
            <input type="text" value={form.notice_popup_title} onChange={(e) => setForm({ ...form, notice_popup_title: e.target.value })} className="form-input" />
          </div>

          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label">Announcement Content</label>
            <textarea value={form.notice_popup_content} onChange={(e) => setForm({ ...form, notice_popup_content: e.target.value })} className="form-input" rows={3} />
          </div>

          <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "12px 24px", fontSize: 14 }}>
            {saving ? "Saving..." : "Save Website Settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
