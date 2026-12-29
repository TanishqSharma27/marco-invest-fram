import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { ProductSubscribeButton } from "@/components/ProductSubscribeButton";
import { getSettingsMap, getUnreadNotificationCount, requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProductDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const user = await requireUser("/products");
  const sp = await searchParams;
  const productId = (sp.id ?? "").trim();
  if (!productId) redirect("/");

  const [settings, unreadCount] = await Promise.all([
    getSettingsMap(),
    getUnreadNotificationCount(user.id),
  ]);

  const db = createServiceSupabase();
  const { data: prod } = await db
    .from("ai_products")
    .select("*")
    .eq("id", productId)
    .eq("status", "active")
    .maybeSingle();

  if (!prod) redirect("/");

  const p = prod as Record<string, unknown>;
  const features = Array.isArray(p.features) ? (p.features as string[]) : [];
  const daily = Number(p.daily_income ?? 0);
  const durationDays = Number(p.duration_days ?? 30);
  let total = Number(p.total_income ?? 0);
  if (total <= 0 && daily > 0) total = daily * durationDays;
  const price = Number(p.subscription_price ?? 0);
  const balance = Number(user.balance);
  const aiModel = String(p.ai_model ?? "GPT-4o Omni");
  const badgeText = p.badge_text ? String(p.badge_text) : null;

  return (
    <AppShell
      siteName={settings.site_name}
      userBalance={balance}
      unreadCount={unreadCount}
      isLoggedIn
    >
      <div className="page-nav">
        <Link href="/" className="page-nav-back">
          <Icon name="arrow-left" size={16} /> Back
        </Link>
        <span className="page-nav-title">{aiModel}</span>
        <div />
      </div>

      <div style={{ padding: "16px 14px 36px 14px" }}>
        <div className="ai-card" style={{ marginTop: 0, borderColor: "var(--border-glow)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span className="p-model-pill">{aiModel}</span>
            {badgeText && <span className="status-pill status-pending">{badgeText}</span>}
          </div>

          <h1 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 21, fontWeight: 800, marginBottom: 8 }}>
            {String(p.name)}
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 16 }}>
            {String(p.description)}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 6,
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: 16,
              padding: "12px 6px",
              textAlign: "center",
            }}
          >
            <div>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700 }}>PRICE</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", marginTop: 3 }}>
                {formatMoney(price)}
              </div>
            </div>
            <div style={{ borderLeft: "1px solid var(--line-soft)" }}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700 }}>DAILY</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800, color: "var(--primary)", marginTop: 3 }}>
                {formatMoney(daily)}
              </div>
            </div>
            <div style={{ borderLeft: "1px solid var(--line-soft)" }}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700 }}>TOTAL</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800, color: "var(--success)", marginTop: 3 }}>
                {formatMoney(total)}
              </div>
            </div>
            <div style={{ borderLeft: "1px solid var(--line-soft)" }}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700 }}>END DAY</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", marginTop: 3 }}>
                {durationDays}d
              </div>
            </div>
          </div>
        </div>

        <div className="ai-card">
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
            AI Capabilities &amp; Limits
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 12, marginBottom: 14 }}>
            <div style={{ background: "var(--bg-secondary)", padding: 10, borderRadius: 12 }}>
              <span style={{ color: "var(--text-muted)", display: "block", fontSize: 10.5 }}>Usage Limit</span>
              <strong style={{ color: "var(--primary)" }}>{String(p.usage_limits ?? "")}</strong>
            </div>
            <div style={{ background: "var(--bg-secondary)", padding: 10, borderRadius: 12 }}>
              <span style={{ color: "var(--text-muted)", display: "block", fontSize: 10.5 }}>Bonus AI Credits</span>
              <strong style={{ color: "var(--success)" }}>
                +{Number(p.ai_credits_bonus ?? 0).toLocaleString("en-IN")} Credits
              </strong>
            </div>
          </div>
          {features.map((feat, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "7px 0",
                borderBottom: "1px solid rgba(255,255,255,0.04)",
                fontSize: 13,
              }}
            >
              <Icon name="check-circle" size={15} style={{ color: "var(--primary)", flexShrink: 0 }} />
              <span>{String(feat).trim()}</span>
            </div>
          ))}
        </div>

        <div className="ai-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, marginBottom: 14 }}>
            <span style={{ color: "var(--text-secondary)" }}>Your Wallet Balance:</span>
            <span
              style={{
                fontFamily: "var(--font-heading), sans-serif",
                fontSize: 17,
                fontWeight: 800,
                color: balance >= price ? "var(--success)" : "var(--error)",
              }}
            >
              {formatMoney(balance)}
            </span>
          </div>

          <ProductSubscribeButton
            productId={String(p.id)}
            productName={String(p.name)}
            price={price}
            balance={balance}
          />
        </div>
      </div>
    </AppShell>
  );
}
