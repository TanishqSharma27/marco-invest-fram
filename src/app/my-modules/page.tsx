import { AppShell } from "@/components/AppShell";
import { MyModulesClient } from "@/components/MyModulesClient";
import { requireUser } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { SubscriptionRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MyModulesPage() {
  const user = await requireUser("/my-modules");
  const db = createServiceSupabase();

  const { data } = await db
    .from("subscriptions")
    .select("*, ai_products(name, product_code, duration_days, usage_limits)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const subscriptions: SubscriptionRow[] = (data ?? []).map((row: Record<string, unknown>) => {
    const prod = (row.ai_products ?? {}) as Record<string, unknown>;
    return {
      id: String(row.id),
      subscription_code: String(row.subscription_code),
      user_id: String(row.user_id),
      product_id: String(row.product_id),
      order_id: row.order_id ? String(row.order_id) : null,
      price_paid: Number(row.price_paid ?? 0),
      daily_income: Number(row.daily_income ?? 0),
      total_income: Number(row.total_income ?? 0),
      income_collected: Number(row.income_collected ?? 0),
      days_credited: Number(row.days_credited ?? 0),
      last_income_date: row.last_income_date ? String(row.last_income_date) : null,
      starts_at: String(row.starts_at),
      expires_at: String(row.expires_at),
      usage_count: Number(row.usage_count ?? 0),
      status: String(row.status),
      created_at: String(row.created_at),
      product_name: String(prod.name ?? "AI Module"),
      ai_model: String(prod.ai_model ?? "GPT-4o"),
      product_code: String(prod.product_code ?? ""),
      icon: String(prod.icon ?? "cpu"),
      duration_days: Number(prod.duration_days ?? 1),
      usage_limits: String(prod.usage_limits ?? ""),
    };
  });

  const totalInvested = subscriptions.reduce((sum, sub) => sum + sub.price_paid, 0);
  const activePlansCount = subscriptions.filter((sub) => sub.status === "active").length;
  const dailyIncomeSum = subscriptions
    .filter((sub) => sub.status === "active")
    .reduce((sum, sub) => sum + sub.daily_income, 0);

  return (
    <AppShell hideHeader isLoggedIn>
      <MyModulesClient
        subscriptions={subscriptions}
        totalInvested={totalInvested}
        dailyIncomeSum={dailyIncomeSum}
        activePlansCount={activePlansCount}
      />
    </AppShell>
  );
}
