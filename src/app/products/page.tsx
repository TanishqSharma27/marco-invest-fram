import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { AiCategoryRow, AiProductRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; q?: string }>;
}) {
  const user = await requireUser("/products");
  const sp = await searchParams;
  const selectedCat = (sp.cat ?? "").trim();
  const searchQuery = (sp.q ?? "").trim();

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

  if (selectedCat) {
    const matched = categories.find((c) => c.slug === selectedCat);
    query = query.eq("category_id", matched ? matched.id : "00000000-0000-0000-0000-000000000000");
  }
  if (searchQuery) {
    query = query.or(`name.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%`);
  }

  const { data: prodData } = await query;
  const products: AiProductRow[] = (prodData ?? []).map((p: Record<string, unknown>) => ({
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
    <AppShell hideHeader isLoggedIn>
      <div className="hero" style={{ paddingBottom: 24 }}>
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">AI Products &amp; Models</span>
          <Link href="/my-modules" className="top__share" aria-label="My Modules">
            <Icon name="cpu" size={19} />
          </Link>
        </div>
        <form method="GET" action="/products" style={{ position: "relative", zIndex: 2, marginTop: 8 }}>
          {selectedCat && <input type="hidden" name="cat" value={selectedCat} />}
          <input
            type="text"
            name="q"
            defaultValue={searchQuery}
            className="form-input"
            placeholder="Search GPT-4o, Claude, Gemini, Sora..."
            style={{
              paddingLeft: 40,
              borderRadius: 999,
              background: "rgba(6,13,9,0.55)",
              borderColor: "rgba(255,255,255,0.18)",
            }}
          />
          <Icon
            name="search"
            size={16}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--primary)",
            }}
          />
        </form>
      </div>

      <div className="content" style={{ paddingTop: 14, paddingBottom: 32 }}>
        <div className="category-tabs">
          <Link
            href={`/products${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ""}`}
            className={`cat-tab ${!selectedCat ? "active" : ""}`}
          >
            All Models
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?cat=${encodeURIComponent(cat.slug)}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`}
              className={`cat-tab ${selectedCat === cat.slug ? "active" : ""}`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {products.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "36px 18px" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🤖</div>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
              No AI Models Found
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 14 }}>
              Try a different search keyword or clear category filters.
            </p>
            <Link href="/products" className="btn-buy">
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="product-list">
            {products.map((p) => {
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
                      style={p.image_url ? { backgroundImage: `url('${p.image_url}')` } : undefined}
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
                    <Link href={`/product-details?id=${p.id}`} className="p-buy">
                      View &amp; Buy ({formatMoney(p.subscription_price)})
                      <span className="p-buy__arrow">
                        <Icon name="chevron-right" size={18} />
                      </span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
