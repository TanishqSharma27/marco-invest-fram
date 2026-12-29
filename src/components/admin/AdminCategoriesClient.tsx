"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";
import type { AiCategoryRow } from "@/lib/types";

export function AdminCategoriesClient({ categories }: { categories: AiCategoryRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const resp = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", name, slug, icon, description }),
    });
    const res = await resp.json();
    setSaving(false);
    showToast(res.message || "Done", res.ok ? "success" : "error");
    if (res.ok) {
      setName("");
      setSlug("");
      setDescription("");
      router.refresh();
    }
  }

  async function toggle(id: string) {
    const resp = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", id }),
    });
    const res = await resp.json();
    showToast(res.message || "Updated", res.ok ? "info" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <>
      <div className="data-table-wrap" style={{ padding: 22, marginBottom: 25 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Add AI Category
        </h3>
        <form
          onSubmit={submit}
          style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr 2fr auto", gap: 12, alignItems: "flex-end" }}
        >
          <div>
            <label className="form-label">Category Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="form-input" placeholder="e.g. AI Coding Copilot" required />
          </div>
          <div>
            <label className="form-label">Slug (URL)</label>
            <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} className="form-input" placeholder="e.g. ai-coding-copilot" />
          </div>
          <div>
            <label className="form-label">Icon</label>
            <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)} className="form-input" placeholder="code" />
          </div>
          <div>
            <label className="form-label">Short Description</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="form-input" placeholder="Summary..." />
          </div>
          <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "12px 18px" }}>
            {saving ? "Saving..." : "+ Add Category"}
          </button>
        </form>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Configured Categories ({categories.length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Category Name</th>
              <th>Slug</th>
              <th>Icon</th>
              <th>Active Modules</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td>#{cat.id.slice(0, 8)}</td>
                <td><strong>{cat.name}</strong></td>
                <td><span style={{ fontFamily: "monospace", color: "var(--primary)" }}>{cat.slug}</span></td>
                <td><Icon name={cat.icon} size={16} style={{ color: "var(--primary)" }} /></td>
                <td><span className="status-pill status-active">{cat.product_count ?? 0} Products</span></td>
                <td>
                  <span className={`status-pill ${cat.status === "active" ? "status-active" : "status-rejected"}`}>
                    ● {cat.status}
                  </span>
                </td>
                <td>
                  <button type="button" onClick={() => toggle(cat.id)} className="btn-action btn-action-primary" style={{ padding: "4px 8px" }}>
                    Toggle Status
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
