import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { AiCategoryRow, AiProductRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const db = createServiceSupabase();
  const [{ data: prods }, { data: cats }] = await Promise.all([
    db.from("ai_products").select("*").order("created_at", { ascending: true }),
    db.from("ai_categories").select("*").order("sort_order", { ascending: true }),
  ]);

  const categories: AiCategoryRow[] = (cats ?? []).map((c) => ({
    ...c,
    status: c.is_active ? "active" : "inactive",
  }));

  const products: AiProductRow[] = (prods ?? []).map((p: Record<string, unknown>) => ({
    id: String(p.id),
    product_code: String(p.product_code ?? ""),
    slug: String(p.slug ?? ""),
    name: String(p.name ?? ""),
    ai_model: String(p.ai_model ?? "GPT-4o Omni"),
    plan_tier: (p.plan_tier === "vip" ? "vip" : "normal") as "normal" | "vip",
    category_id: String(p.category_id),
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
  }));

  return (
    <AdminPageFrame title="AI Modules & Models Management">
      <AdminProductsClient products={products} categories={categories} />
    </AdminPageFrame>
  );
}
