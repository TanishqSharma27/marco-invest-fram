"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";
import type { AiCategoryRow, AiProductRow } from "@/lib/types";

export function HomeDashboardClient({
  products,
  categories,
  boughtCounts,
  ptab,
  catFilter,
  minRecharge,
  minWithdraw,
  l1Pct,
  l2Pct,
  l3Pct,
  supportTg,
  noticeEnabled,
  noticeTitle,
}: {
  products: AiProductRow[];
  categories: AiCategoryRow[];
  boughtCounts: Record<string, number>;
  ptab: "normal" | "vip";
  catFilter: string;
  minRecharge: string;
  minWithdraw: string;
  l1Pct: string;
  l2Pct: string;
  l3Pct: string;
  supportTg: string;
  noticeEnabled: boolean;
  noticeTitle: string;
}) {
  const router = useRouter();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<AiProductRow | null>(null);
  const [buying, setBuying] = useState(false);
  const [svcOpen, setSvcOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % 3);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!noticeEnabled || typeof window === "undefined") return;
    if (sessionStorage.getItem("marco_notice_dismissed")) return;
    const t = setTimeout(() => setWelcomeOpen(true), 0);
    return () => clearTimeout(t);
  }, [noticeEnabled]);

  function closeWelcome() {
    setWelcomeOpen(false);
    try {
      sessionStorage.setItem("marco_notice_dismissed", "1");
    } catch {
      // Ignore
    }
  }

  async function confirmPurchase() {
    if (!selectedProduct) return;
    setBuying(true);
    try {
      const resp = await fetch("/api/products/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: selectedProduct.id }),
      });
      const res = await resp.json();
      setBuying(false);
      const pid = selectedProduct.id;
      const priceRaw = selectedProduct.subscription_price;
      setSelectedProduct(null);

      if (res.ok) {
        showToast(res.message || "Activated successfully!", "success", 3000);
        setTimeout(() => router.push("/my-modules"), 1200);
      } else {
        showToast(res.message || "Purchase failed", "error", 3200);
        if (res.code === "low_balance") {
          setTimeout(() => {
            router.push(`/recharge?amount=${encodeURIComponent(priceRaw)}&item=${encodeURIComponent(pid)}`);
          }, 1400);
        }
      }
    } catch {
      setBuying(false);
      setSelectedProduct(null);
      showToast("Network error. Please try again.", "error");
    }
  }

  return (
    <>
      {/* Banner Slider */}
      <div className="banner">
        <div
          className="banner-track"
          style={{ transform: `translateX(-${slideIdx * 100}%)` }}
        >
          <div className="banner-slide banner-slide--1">
            <span className="banner-slide__tag">⚡ AI Compute Clusters</span>
            <div className="banner-slide__title">GPT-4o &amp; Claude 3.5 Daily Nodes</div>
            <div className="banner-slide__sub">
              Activate 2 to 30 day AI model plans &amp; earn automated daily payouts.
            </div>
          </div>
          <div className="banner-slide banner-slide--2">
            <span className="banner-slide__tag">🎡 Daily Rewards</span>
            <div className="banner-slide__title">Spin Lucky Wheel &amp; Win ₹400</div>
            <div className="banner-slide__sub">
              Active plan holders receive 1 free cash spin every single day!
            </div>
          </div>
          <div className="banner-slide banner-slide--3">
            <span className="banner-slide__tag">🚀 3-Tier Team Bonus</span>
            <div className="banner-slide__title">Earn {l1Pct}% + {l2Pct}% + {l3Pct}% Commissions</div>
            <div className="banner-slide__sub">
              Invite your network to Marco AI Tools and earn instant referral cash.
            </div>
          </div>
        </div>
        <button
          type="button"
          className="banner-nav banner-nav--prev"
          onClick={() => setSlideIdx((p) => (p + 2) % 3)}
          aria-label="Previous"
        >
          <Icon name="chevron-left" size={18} />
        </button>
        <button
          type="button"
          className="banner-nav banner-nav--next"
          onClick={() => setSlideIdx((p) => (p + 1) % 3)}
          aria-label="Next"
        >
          <Icon name="chevron-right" size={18} />
        </button>
        <div className="banner-dots">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`banner-dot ${slideIdx === i ? "active" : ""}`}
            />
          ))}
        </div>
      </div>

      {/* 4 Quick Action Buttons */}
      <div className="quick">
        <Link href="/recharge" className="quick-item">
          <span className="quick-ic">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4.89 9.61a.75.75 0 0 1 .72-.73h3.86a.73.73 0 1 1 0 1.46H5.61a.72.72 0 0 1-.72-.73Z" fill="currentColor" />
              <path fillRule="evenodd" clipRule="evenodd" d="M21.19 10H18.21C15.94 10 14 11.74 14 14s1.94 4 4.21 4h2.98c.92-.06 1.74-.76 1.81-1.74V11.74c-.07-.98-.89-1.68-1.81-1.74Zm-3.22 5.07c.59 0 1.06-.48 1.06-1.07s-.47-1.07-1.06-1.07c-.58 0-1.06.48-1.06 1.07s.48 1.07 1.06 1.07Z" fill="currentColor" />
              <path opacity="0.45" d="M21.14 10c0-1.18-.04-2.45-.8-3.35-.75-.8-1.7-1.18-2.87-1.35C16.1 5 14.64 5 12.81 5h-2.12C8.86 5 7.4 5 6.26 5.15c-1.17.16-2.12.49-2.87 1.24S2.31 8.09 2.15 9.26C2 10.4 2 11.86 2 13.69v.11c0 1.84 0 3.29.15 4.43.16 1.17.49 2.12 1.24 2.87.75.75 1.7 1.08 2.87 1.24C7.4 22.5 8.86 22.5 10.69 22.5h2.12c1.83 0 3.29 0 4.43-.15 1.17-.16 2.12-.49 2.87-1.24.66-.7.95-1.57 1.03-2.92-.94.01-1.88 0-2.93 0-2.27 0-4.21-1.74-4.21-4s1.94-4 4.21-4h2.93Z" fill="currentColor" />
            </svg>
          </span>
          <span className="quick-lbl">Recharge</span>
        </Link>

        <Link href="/withdraw" className="quick-item">
          <span className="quick-ic">
            <svg viewBox="0 0 24 24" fill="none">
              <path opacity="0.45" d="M9 20h6c1.89 0 2.83 0 3.41-.59.47-.47.57-1.17.59-2.41H5c.02 1.24.11 1.94.59 2.41C6.17 20 7.11 20 9 20Z" fill="currentColor" />
              <path d="M11.25 6H9c-1.89 0-2.83 0-3.41.59C5 7.17 5 8.11 5 10v7h14v-7c0-1.89 0-2.83-.59-3.41C17.83 6 16.89 6 15 6h-2.25v4.97l.68-.79a.75.75 0 1 1 1.14.97l-2 2.33a.75.75 0 0 1-1.14 0l-2-2.33a.75.75 0 1 1 1.14-.97l.68.79V6Z" fill="currentColor" />
              <path opacity="0.45" d="M18.11 3H5.89C3.74 3 2 4.8 2 7.02c0 1.9 1.28 3.5 3 3.92V10c0-1.89 0-2.83.59-3.41C6.17 6 7.11 6 9 6h6c1.89 0 2.83 0 3.41.59C19 7.17 19 8.11 19 10v.94c1.72-.42 3-2.02 3-3.92C22 4.8 20.26 3 18.11 3Z" fill="currentColor" />
            </svg>
          </span>
          <span className="quick-lbl">Withdraw</span>
        </Link>

        <Link href="/referral" className="quick-item">
          <span className="quick-ic">
            <svg viewBox="0 0 24 24" fill="none">
              <g opacity="0.5">
                <path d="M7.2 7.56a.75.75 0 0 0-1-1.12A8.73 8.73 0 0 0 3.25 13a.75.75 0 0 0 1.5 0c0-2.17.95-4.11 2.45-5.44Zm10.59-1.12a.75.75 0 0 0-1 1.12A7.23 7.23 0 0 1 19.25 13a.75.75 0 0 0 1.5 0c0-2.61-1.15-4.96-2.96-6.56Zm-7.6 13.58a.75.75 0 0 0-.37 1.45 8.78 8.78 0 0 0 4.37 0 .75.75 0 1 0-.37-1.45 7.28 7.28 0 0 1-3.63 0Z" fill="currentColor" />
              </g>
              <circle cx="12" cy="6" r="3" fill="currentColor" />
              <circle cx="5.5" cy="18" r="3" fill="currentColor" />
              <circle cx="18.5" cy="18" r="3" fill="currentColor" />
            </svg>
          </span>
          <span className="quick-lbl">Invite</span>
        </Link>

        <button type="button" className="quick-item" onClick={() => setSvcOpen(true)}>
          <span className="quick-ic">
            <svg viewBox="0 0 24 24" fill="none">
              <path fillRule="evenodd" clipRule="evenodd" d="M10.4 22.48l.28-.46c.44-.75.66-1.12 1.01-1.33.35-.21.81-.22 1.73-.25.86-.03 1.43-.1 1.93-.31 1.04-.43 1.86-1.26 2.29-2.3.32-.78.32-1.76.32-3.74v-.85c0-2.77 0-4.16-.62-5.18a4.5 4.5 0 0 0-1.4-1.4C14.92 6.04 13.53 6.04 10.75 6.04H8.21C5.43 6.04 4.04 6.04 3.03 6.66a4.5 4.5 0 0 0-1.4 1.4C1 9.08 1 10.47 1 13.24v.85c0 1.98 0 2.96.32 3.74.43 1.04 1.26 1.87 2.3 2.3.49.2 1.07.28 1.93.31.91.03 1.37.04 1.72.25.36.21.58.58 1.02 1.33l.27.46c.41.69 1.43.69 1.84 0Zm2.79-7.96a1.06 1.06 0 1 0 0-2.12 1.06 1.06 0 0 0 0 2.12Zm-3.71 0a1.06 1.06 0 1 0 0-2.12 1.06 1.06 0 0 0 0 2.12Zm-3.71 0a1.06 1.06 0 1 0 0-2.12 1.06 1.06 0 0 0 0 2.12Z" fill="currentColor" />
              <path opacity="0.45" d="M15.49 1c1.26 0 2.27 0 3.08.08.83.08 1.53.24 2.15.62a4.5 4.5 0 0 1 1.58 1.58c.38.62.54 1.32.62 2.15.08.81.08 1.82.08 3.08v.87c0 .9 0 1.62-.04 2.2-.04.6-.13 1.11-.32 1.58a4.5 4.5 0 0 1-2.68 2.62h-2.01c.02-.36.02-.96.02-1.69v-.85c0-2.77 0-4.16-.62-5.18a4.5 4.5 0 0 0-1.4-1.4C14.92 6.04 13.53 6.04 10.75 6.04H5.73V4.41c.06-.35.22-.74.48-1.13a4.5 4.5 0 0 1 1.57-1.58c.63-.38 1.33-.54 2.16-.62C10.74 1 11.75 1 13.02 1h2.47Z" fill="currentColor" />
            </svg>
          </span>
          <span className="quick-lbl">Online</span>
        </button>
      </div>

      {/* Main Product Tabs & AI Model Plans */}
      <div className="content">
        <div className="product-tabs">
          <Link
            href={`/?ptab=normal${catFilter ? `&cat=${encodeURIComponent(catFilter)}` : ""}`}
            className={`product-tab ${ptab === "normal" ? "is-active" : ""}`}
          >
            Normal Plan
          </Link>
          <Link
            href={`/?ptab=vip${catFilter ? `&cat=${encodeURIComponent(catFilter)}` : ""}`}
            className={`product-tab ${ptab === "vip" ? "is-active" : ""}`}
          >
            VIP Plan
          </Link>
        </div>

        {/* Category Pills */}
        <div className="category-tabs">
          <Link
            href={`/?ptab=${ptab}`}
            className={`cat-tab ${!catFilter ? "active" : ""}`}
          >
            All Models
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/?ptab=${ptab}&cat=${encodeURIComponent(cat.slug)}`}
              className={`cat-tab ${catFilter === cat.slug ? "active" : ""}`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Product Cards List */}
        <div className="product-list">
          {products.length === 0 ? (
            <div className="ai-card" style={{ textAlign: "center", padding: "36px 16px" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🤖</div>
              <div style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: 4 }}>
                No AI Plans Found
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 14 }}>
                Switch tabs or clear category filter to view available AI models.
              </div>
              <Link href={`/?ptab=${ptab}`} className="btn-buy">
                Show All Plans
              </Link>
            </div>
          ) : (
            products.map((p) => {
              const bought = boughtCounts[p.id] ?? 0;
              const limit = Math.max(1, Number(p.purchase_limit ?? 10));
              const isFull = bought >= limit;
              const daily = Number(p.daily_income ?? 0);
              let total = Number(p.total_income ?? 0);
              if (total <= 0 && daily > 0) total = daily * Number(p.duration_days);

              return (
                <div className="product" key={p.id}>
                  <div className="p-head-row">
                    <div className="p-title">{p.name}</div>
                    <span className="p-model-pill">{p.ai_model || "GPT-4o"}</span>
                  </div>

                  <div className="p-body">
                    <div
                      className="p-media"
                      style={
                        p.image_url
                          ? { backgroundImage: `url('${p.image_url}')` }
                          : undefined
                      }
                    >
                      <span className={`p-quota ${isFull ? "is-full" : ""}`}>
                        Limit {bought}/{limit}
                      </span>
                      {!p.image_url && (
                        <>
                          <div className="p-media-ai-icon">
                            <Icon name={p.icon || "cpu"} size={24} />
                          </div>
                          <div className="p-media-model-txt">{p.ai_model || "GPT-4o"}</div>
                          <div className="p-media-credits">
                            +{Number(p.ai_credits_bonus).toLocaleString("en-IN")} Credits
                          </div>
                        </>
                      )}
                    </div>

                    <div className="p-stats">
                      <div className="p-row p-row--price">
                        <span className="p-dot" />
                        <span className="p-lbl">Price</span>
                        <span className="p-val">{formatMoney(p.subscription_price)}</span>
                      </div>
                      <div className="p-row">
                        <span className="p-dot" />
                        <span className="p-lbl">Daily</span>
                        <span className="p-val">{formatMoney(daily)}</span>
                      </div>
                      <div className="p-row">
                        <span className="p-dot" />
                        <span className="p-lbl">Total</span>
                        <span className="p-val">{formatMoney(total)}</span>
                      </div>
                      <div className="p-row p-row--end">
                        <span className="p-dot" />
                        <span className="p-lbl">End day</span>
                        <span className="p-val">{p.duration_days} day</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-actions-row">
                    <button
                      type="button"
                      className="p-buy"
                      disabled={isFull}
                      style={isFull ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                      onClick={() => setSelectedProduct(p)}
                    >
                      {isFull ? "Limit Reached" : "Buy Now"}
                      <span className="p-buy__arrow">
                        <Icon name="chevron-right" size={18} />
                      </span>
                    </button>
                    <Link
                      href={`/product-details?id=${p.id}`}
                      className="p-info-btn"
                      title="View AI Specs"
                    >
                      <Icon name="info" size={16} />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Support Button */}
      <button
        type="button"
        onClick={() => setSvcOpen(true)}
        className="float-support"
        aria-label="Customer Support"
      >
        <span className="sup-ic">
          <Icon name="headphones" size={22} />
        </span>
        <span className="sup-txt">Support</span>
      </button>

      {/* Confirm Purchase Modal */}
      <div
        className={`confirm-ov ${selectedProduct ? "show" : ""}`}
        onClick={() => setSelectedProduct(null)}
      />
      <div className={`confirm-card ${selectedProduct ? "show" : ""}`}>
        <div className="cf-img">⚡</div>
        <div className="cf-name">{selectedProduct?.name ?? "AI Plan"}</div>
        <div className="cf-model">Model: {selectedProduct?.ai_model ?? "GPT-4o"}</div>
        <div className="cf-amt-lbl">Price</div>
        <div className="cf-amt">{formatMoney(selectedProduct?.subscription_price)}</div>
        <div className="cf-meta">
          <div className="cf-meta-item">
            <div className="m-lbl">Daily Income</div>
            <div className="m-val gold">{formatMoney(selectedProduct?.daily_income)}</div>
          </div>
          <div className="cf-meta-item">
            <div className="m-lbl">Duration</div>
            <div className="m-val">{selectedProduct?.duration_days ?? 0} Days</div>
          </div>
        </div>
        <div className="cf-actions">
          <button type="button" className="cf-no" onClick={() => setSelectedProduct(null)}>
            No
          </button>
          <button type="button" className="cf-yes" onClick={confirmPurchase} disabled={buying}>
            {buying ? "Processing..." : "Yes, Buy"}
          </button>
        </div>
      </div>

      {/* Customer Service Bottom Sheet */}
      <div
        className={`sheet-ov ${svcOpen ? "show" : ""}`}
        onClick={() => setSvcOpen(false)}
      />
      <div className={`svc-sheet ${svcOpen ? "show" : ""}`}>
        <div className="bs-grab" />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 12,
            borderBottom: "1px solid var(--border-color)",
            marginBottom: 12,
          }}
        >
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 17, fontWeight: 700 }}>
            Customer Service
          </h3>
          <button
            type="button"
            onClick={() => setSvcOpen(false)}
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "var(--bg-secondary)",
              color: "var(--text-secondary)",
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 13,
            borderRadius: 18,
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-color)",
            marginBottom: 10,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: "var(--primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary-ink)",
            }}
          >
            <Icon name="message-circle" size={22} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Helpdesk Ticket Support</div>
            <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
              Submit an inquiry to Marco AI Admin
            </div>
          </div>
          <Link href="/support" className="btn-buy" style={{ padding: "7px 14px", fontSize: 12 }}>
            Open
          </Link>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 13,
            borderRadius: 18,
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-color)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#061D0F",
            }}
          >
            <Icon name="send" size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Official Telegram Support</div>
            <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
              Live agent assistance &amp; updates
            </div>
          </div>
          <a
            href={supportTg}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-buy"
            style={{ padding: "7px 14px", fontSize: 12 }}
          >
            Join
          </a>
        </div>
      </div>

      {/* Welcome Popup Modal */}
      {welcomeOpen && (
        <div className="pop-ov">
          <div className="pop-card">
            <button
              type="button"
              className="pop-x"
              onClick={closeWelcome}
              aria-label="Close"
            >
              ✕
            </button>
            <div className="pop-top">
              <div
                style={{
                  background: "#040A06",
                  padding: "6px 14px",
                  borderRadius: 18,
                  border: "1px solid rgba(43,251,118,0.4)",
                  marginBottom: 4,
                }}
              >
                <img
                  src="/assets/images/logo.png"
                  alt="Marco AI Tools"
                  className="marco-logo-mask"
                  style={{ width: 160, height: "auto" }}
                />
              </div>
              <div className="pop-title">{noticeTitle}</div>
              <span className="pop-uline" />
            </div>
            <div className="wp-grid">
              <div className="wp-tile">
                <span>Min deposit</span>
                <b>{formatMoney(minRecharge)}</b>
              </div>
              <div className="wp-tile">
                <span>Min withdraw</span>
                <b>{formatMoney(minWithdraw)}</b>
              </div>
            </div>
            <div className="wp-comm">
              <div className="wp-comm__t">Invite commission</div>
              <div className="wp-comm__row">
                <div className="wp-lv">
                  <span>Level 1</span>
                  <b>{l1Pct}%</b>
                </div>
                <div className="wp-lv">
                  <span>Level 2</span>
                  <b>{l2Pct}%</b>
                </div>
                <div className="wp-lv">
                  <span>Level 3</span>
                  <b>{l3Pct}%</b>
                </div>
              </div>
            </div>
            <div className="pop-cta-row">
              <Link href="/support" className="pop-cta pop-cta--sup" onClick={closeWelcome}>
                Support
              </Link>
              <button type="button" className="pop-cta" onClick={closeWelcome}>
                Explore AI
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
