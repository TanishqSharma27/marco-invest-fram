"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";
import type { AiCategoryRow, AiProductRow } from "@/lib/types";

const DEFAULT_FEATURES =
  "Flagship AI Model Node\nAutomated Daily Income Payout\nUltra-low latency inference\nBonus AI Credits Included";

export function AdminProductsClient({
  products,
  categories,
}: {
  products: AiProductRow[];
  categories: AiCategoryRow[];
}) {
  const router = useRouter();
  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [aiModel, setAiModel] = useState("OpenAI GPT-4o");
  const [planTier, setPlanTier] = useState<"normal" | "vip">("normal");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("720");
  const [dailyIncome, setDailyIncome] = useState("4354");
  const [durationDays, setDurationDays] = useState("2");
  const [totalIncome, setTotalIncome] = useState("8708");
  const [purchaseLimit, setPurchaseLimit] = useState("10");
  const [originalPrice, setOriginalPrice] = useState("1499");
  const [bonusCredits, setBonusCredits] = useState("1500");
  const [usageLimits, setUsageLimits] = useState("Unlimited Queries");
  const [icon, setIcon] = useState("cpu");
  const [badgeText, setBadgeText] = useState("HOT");
  const [shortDesc, setShortDesc] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState(DEFAULT_FEATURES);
  const [isOffer, setIsOffer] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [saving, setSaving] = useState(false);

  function loadEdit(p: AiProductRow) {
    setEditId(p.id);
    setName(p.name);
    setAiModel(p.ai_model);
    setPlanTier(p.plan_tier);
    setCategoryId(p.category_id);
    setPrice(String(p.subscription_price));
    setDailyIncome(String(p.daily_income));
    setDurationDays(String(p.duration_days));
    setTotalIncome(String(p.total_income));
    setPurchaseLimit(String(p.purchase_limit));
    setOriginalPrice(String(p.original_price ?? ""));
    setBonusCredits(String(p.ai_credits_bonus));
    setUsageLimits(p.usage_limits);
    setIcon(p.icon);
    setBadgeText(p.badge_text ?? "");
    setShortDesc(p.short_desc);
    setImageUrl(p.image_url ?? "");
    setDescription(p.description);
    setFeatures(Array.isArray(p.features) ? p.features.join("\n") : "");
    setIsOffer(Boolean(p.is_offer_plan));
    setIsFeatured(Boolean(p.is_featured));
    setIsPopular(Boolean(p.is_popular));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditId("");
    setName("");
    setShortDesc("");
    setImageUrl("");
    setDescription("");
    setFeatures(DEFAULT_FEATURES);
    setIsOffer(false);
    setIsFeatured(false);
    setIsPopular(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const resp = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          id: editId,
          name,
          ai_model: aiModel,
          plan_tier: planTier,
          category_id: categoryId,
          subscription_price: price,
          daily_income: dailyIncome,
          duration_days: durationDays,
          total_income: totalIncome,
          purchase_limit: purchaseLimit,
          original_price: originalPrice.trim(),
          ai_credits_bonus: bonusCredits,
          usage_limits: usageLimits,
          icon,
          badge_text: badgeText,
          short_desc: shortDesc,
          image_url: imageUrl.trim(),
          description,
          features,
          is_offer_plan: isOffer,
          is_featured: isFeatured,
          is_popular: isPopular,
        }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      const succeeded = resp.ok && Boolean(res.ok);
      showToast(res.message || (succeeded ? "Saved" : "Failed to save product."), succeeded ? "success" : "error");
      if (succeeded) {
        resetForm();
        router.refresh();
      }
    } catch {
      showToast("Network error while saving product.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(id: string) {
    try {
      const resp = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle", id }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      const succeeded = resp.ok && Boolean(res.ok);
      showToast(res.message || (succeeded ? "Updated" : "Failed to update status."), succeeded ? "info" : "error");
      if (succeeded) router.refresh();
    } catch {
      showToast("Network error while updating status.", "error");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this AI product?")) return;
    try {
      const resp = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
      const res = await resp.json().catch(() => ({ ok: false, message: "Invalid server response." }));
      const succeeded = resp.ok && Boolean(res.ok);
      showToast(res.message || (succeeded ? "Deleted" : "Failed to delete product."), succeeded ? "success" : "error");
      if (succeeded) router.refresh();
    } catch {
      showToast("Network error while deleting product.", "error");
    }
  }

  function recalcTotal(nextDaily: string, nextDays: string) {
    const d = Number(nextDaily) || 0;
    const n = Number(nextDays) || 0;
    if (d > 0 && n > 0) setTotalIncome(String(Math.round(d * n)));
  }

  return (
    <>
      <div className="data-table-wrap" style={{ padding: 24 }}>
        <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
          {editId ? `Edit AI Module: ${name}` : "Create New AI Model Plan"}
        </h3>
        <form onSubmit={submit}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="form-label">Product Name *</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="form-input" required />
            </div>
            <div>
              <label className="form-label">AI Model *</label>
              <input type="text" value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Plan Tab Tier *</label>
              <select value={planTier} onChange={(e) => setPlanTier(e.target.value as "normal" | "vip")} className="form-input">
                <option value="normal">Normal Plan</option>
                <option value="vip">VIP Plan</option>
              </select>
            </div>
            <div>
              <label className="form-label">Category *</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="form-input">
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="form-label">Price (₹) *</label>
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="form-input" required />
            </div>
            <div>
              <label className="form-label" style={{ color: "var(--primary)" }}>Daily Income (₹) *</label>
              <input
                type="number"
                value={dailyIncome}
                onChange={(e) => {
                  setDailyIncome(e.target.value);
                  recalcTotal(e.target.value, durationDays);
                }}
                className="form-input"
                required
              />
            </div>
            <div>
              <label className="form-label">End Day (Days) *</label>
              <input
                type="number"
                value={durationDays}
                onChange={(e) => {
                  setDurationDays(e.target.value);
                  recalcTotal(dailyIncome, e.target.value);
                }}
                className="form-input"
                min={1}
                required
              />
            </div>
            <div>
              <label className="form-label" style={{ color: "var(--success)" }}>Total Return (₹)</label>
              <input type="number" value={totalIncome} onChange={(e) => setTotalIncome(e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Buy Limit</label>
              <input type="number" value={purchaseLimit} onChange={(e) => setPurchaseLimit(e.target.value)} className="form-input" min={1} required />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="form-label">Original Price (₹)</label>
              <input type="number" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Bonus AI Credits</label>
              <input type="number" value={bonusCredits} onChange={(e) => setBonusCredits(e.target.value)} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Usage Limits</label>
              <input type="text" value={usageLimits} onChange={(e) => setUsageLimits(e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Icon Name</label>
              <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Badge Text</label>
              <input type="text" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} className="form-input" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="form-label">Short Description *</label>
              <input type="text" value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="form-input" required />
            </div>
            <div>
              <label className="form-label">Image URL (Optional)</label>
              <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="form-input" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Full Detailed Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="form-input" rows={2} />
          </div>

          <div className="form-group">
            <label className="form-label">Features List (One per line)</label>
            <textarea value={features} onChange={(e) => setFeatures(e.target.value)} className="form-input" rows={3} />
          </div>

          <div style={{ display: "flex", gap: 22, alignItems: "center", marginBottom: 18, flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isOffer} onChange={(e) => setIsOffer(e.target.checked)} style={{ accentColor: "var(--primary)" }} />
              <span>Mark as Offer Plan</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} style={{ accentColor: "var(--primary)" }} />
              <span>Feature on Home Dashboard</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} style={{ accentColor: "var(--primary)" }} />
              <span>Display in Popular Section</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" disabled={saving} className="btn-action btn-action-primary" style={{ padding: "10px 20px" }}>
              {saving ? "Saving..." : editId ? "Update AI Module" : "Create AI Module"}
            </button>
            {editId && (
              <button type="button" onClick={resetForm} className="btn-action btn-action-reject" style={{ padding: "10px 16px" }}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="data-table-wrap">
        <div className="table-header">
          <div className="table-title">Configured AI Modules &amp; Models ({products.length})</div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product &amp; AI Model</th>
              <th>Tab Tier</th>
              <th>Price</th>
              <th>Daily</th>
              <th>Total</th>
              <th>End Day</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.name}</strong>
                  <div style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600 }}>Model: {p.ai_model}</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "monospace" }}>
                    {p.product_code} • Limit {p.purchase_limit}
                  </div>
                </td>
                <td>
                  <span className={`status-pill ${p.plan_tier === "vip" ? "status-pending" : "status-active"}`}>
                    {p.plan_tier.toUpperCase()}
                  </span>
                </td>
                <td><strong>{formatMoney(p.subscription_price)}</strong></td>
                <td><strong style={{ color: "var(--primary)" }}>{formatMoney(p.daily_income)}</strong></td>
                <td><strong style={{ color: "var(--success)" }}>{formatMoney(p.total_income)}</strong></td>
                <td>{p.duration_days} Days</td>
                <td>
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    className={`status-pill ${p.status === "active" ? "status-active" : "status-rejected"}`}
                  >
                    ● {p.status}
                  </button>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" onClick={() => loadEdit(p)} className="btn-action btn-action-primary" style={{ padding: "4px 8px" }}>
                      Edit
                    </button>
                    <button type="button" onClick={() => remove(p.id)} className="btn-action btn-action-reject" style={{ padding: "4px 8px" }}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
