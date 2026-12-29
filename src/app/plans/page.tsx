import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ ptab?: string }>;
}) {
  await requireUser("/plans");
  const sp = await searchParams;
  const ptab = sp.ptab === "normal" || sp.ptab === "vip" ? sp.ptab : "all";

  const db = createServiceSupabase();
  const { data } = await db
    .from("ai_products")
    .select("*")
    .eq("status", "active")
    .order("subscription_price", { ascending: true });

  const products = (data ?? [])
    .map((p: Record<string, unknown>) => ({
      id: String(p.id),
      name: String(p.name),
      ai_model: String(p.ai_model ?? "GPT-4o Omni"),
      plan_tier: p.plan_tier === "vip" ? "vip" : "normal",
      icon: String(p.icon ?? "cpu"),
      subscription_price: Number(p.subscription_price ?? 0),
      daily_income: Number(p.daily_income ?? 0),
      total_income: Number(p.total_income ?? 0),
      duration_days: Number(p.duration_days ?? 30),
      ai_credits_bonus: Number(p.ai_credits_bonus ?? 0),
    }))
    .filter((p) => (ptab === "all" ? true : p.plan_tier === ptab));

  return (
    <AppShell hideHeader isLoggedIn>
      <div className="hero" style={{ paddingBottom: 58 }}>
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">AI Subscription Plans</span>
          <Link href="/my-modules" className="top__share" aria-label="My Orders">
            <Icon name="cpu" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.84)", fontWeight: 600 }}>
            Choose Your AI Compute Tier
          </div>
          <div className="hero__v" style={{ fontSize: 26 }}>
            GPT-4o • Claude 3.5 • Gemini
          </div>
        </div>
      </div>

      <div className="seg">
        <Link href="/plans?ptab=all" className={ptab === "all" ? "on" : ""}>
          All Plans
        </Link>
        <Link href="/plans?ptab=normal" className={ptab === "normal" ? "on" : ""}>
          Normal
        </Link>
        <Link href="/plans?ptab=vip" className={ptab === "vip" ? "on" : ""}>
          VIP
        </Link>
      </div>

      <div className="content" style={{ paddingTop: 14, paddingBottom: 32 }}>
        <div className="product-list">
          {products.map((p) => {
            const daily = p.daily_income;
            let total = p.total_income;
            if (total <= 0 && daily > 0) total = daily * p.duration_days;
            return (
              <div className="product" key={p.id}>
                <div className="p-head-row">
                  <div className="p-title">{p.name}</div>
                  <span className="p-model-pill">{p.ai_model}</span>
                </div>
                <div className="p-body">
                  <div className="p-media">
                    <span className="p-quota">{p.plan_tier.toUpperCase()}</span>
                    <div className="p-media-ai-icon">
                      <Icon name={p.icon} size={24} />
                    </div>
                    <div className="p-media-model-txt">{p.ai_model}</div>
                    <div className="p-media-credits">
                      +{p.ai_credits_bonus.toLocaleString("en-IN")} Credits
                    </div>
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
                  <Link href={`/product-details?id=${p.id}`} className="p-buy">
                    View Features &amp; Subscribe
                    <span className="p-buy__arrow">
                      <Icon name="chevron-right" size={18} />
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
