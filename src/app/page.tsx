import { AppShell } from "@/components/AppShell";
import { HomeDashboardClient } from "@/components/HomeDashboardClient";
import { getSettingsMap, getUnreadNotificationCount, requireUser } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { AiCategoryRow, AiProductRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ptab?: string; cat?: string }>;
}) {
  const user = await requireUser("/");
  const sp = await searchParams;
  const ptab: "normal" | "vip" = sp.ptab === "vip" ? "vip" : "normal";
  const catFilter = (sp.cat ?? "").trim();

  const [settings, unreadCount] = await Promise.all([
    getSettingsMap(),
    getUnreadNotificationCount(user.id),
  ]);

  const db = createServiceSupabase();
  const { data: catData } = await db
    .from("ai_categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  const categories: AiCategoryRow[] = (catData ?? []).map((c) => ({
    ...c,
    status: c.is_active ? "active" : "inactive",
  }));

  const { data: subCounts } = await db
    .from("subscriptions")
    .select("product_id")
    .eq("user_id", user.id);
  const boughtCounts: Record<string, number> = {};
  for (const row of subCounts ?? []) {
    boughtCounts[row.product_id] = (boughtCounts[row.product_id] ?? 0) + 1;
  }

  let query = db
    .from("ai_products")
    .select("*, ai_categories(name, slug)")
    .eq("status", "active")
    .order("subscription_price", { ascending: true });

  if (catFilter) {
    const matched = categories.find((c) => c.slug === catFilter);
    if (matched) {
      query = query.eq("category_id", matched.id);
    } else {
      query = query.eq("category_id", "00000000-0000-0000-0000-000000000000");
    }
  }

  const { data: prodData } = await query;
  const products: AiProductRow[] = (prodData ?? [])
    .map((p: Record<string, unknown>) => ({
      id: String(p.id),
      product_code: String(p.product_code ?? ""),
      slug: String(p.slug ?? ""),
      name: String(p.name ?? ""),
      ai_model: String(p.ai_model ?? "GPT-4o Omni"),
      plan_tier: (p.plan_tier === "vip" ? "vip" : "normal") as "normal" | "vip",
      category_id: String(p.category_id),
      category_name: (p.ai_categories as { name?: string } | null)?.name ?? null,
      category_slug: (p.ai_categories as { slug?: string } | null)?.slug ?? null,
      icon: String(p.icon ?? "cpu"),
      image_url: (p.image_url as string | null) ?? null,
      badge_text: (p.badge_text as string | null) ?? null,
      short_desc: String(p.short_description ?? ""),
      description: String(p.description ?? ""),
      features: Array.isArray(p.features) ? (p.features as string[]) : [],
      subscription_price: Number(p.subscription_price ?? 0),
      original_price: p.original_price ? Number(p.original_price) : null,
      daily_income: Number(p.daily_income ?? 0),
      total_income: Number(p.total_income ?? 0),
      duration_days: Number(p.duration_days ?? 30),
      purchase_limit: Number(p.purchase_limit ?? 10),
      usage_limits: String(p.usage_limits ?? ""),
      ai_credits_bonus: Number(p.ai_credits_bonus ?? 0),
      is_offer_plan: Boolean(p.is_offer_plan),
      is_featured: Boolean(p.is_featured),
      is_popular: Boolean(p.is_popular),
      status: String(p.status ?? "active"),
      created_at: String(p.created_at ?? ""),
    }))
    .filter((p) => (ptab === "vip" ? p.plan_tier === "vip" : p.plan_tier !== "vip"));

  return (
    <AppShell
      siteName={settings.site_name}
      userBalance={Number(user.balance)}
      unreadCount={unreadCount}
      isLoggedIn
    >
      <HomeDashboardClient
        products={products}
        categories={categories}
        boughtCounts={boughtCounts}
        ptab={ptab}
        catFilter={catFilter}
        minRecharge={settings.min_recharge}
        minWithdraw={settings.min_withdrawal}
        l1Pct={settings.referral_l1_pct}
        l2Pct={settings.referral_l2_pct}
        l3Pct={settings.referral_l3_pct}
        supportTg={settings.support_telegram}
        noticeEnabled={settings.notice_popup_enabled === "1"}
        noticeTitle={settings.notice_popup_title}
      />
    </AppShell>
  );
}
