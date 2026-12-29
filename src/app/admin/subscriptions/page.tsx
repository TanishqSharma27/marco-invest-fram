import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminSubscriptionsClient } from "@/components/admin/AdminSubscriptionsClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { SubscriptionRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  const db = createServiceSupabase();
  const { data } = await db
    .from("subscriptions")
    .select("*, profiles(username), ai_products(name, product_code)")
    .order("created_at", { ascending: false });

  const subscriptions: SubscriptionRow[] = (data ?? []).map((s: Record<string, unknown>) => ({
    id: String(s.id),
    subscription_code: String(s.subscription_code),
    user_id: String(s.user_id),
    product_id: String(s.product_id),
    order_id: s.order_id ? String(s.order_id) : null,
    price_paid: Number(s.price_paid ?? 0),
    daily_income: Number(s.daily_income ?? 0),
    total_income: Number(s.total_income ?? 0),
    income_collected: Number(s.income_collected ?? 0),
    days_credited: Number(s.days_credited ?? 0),
    last_income_date: s.last_income_date ? String(s.last_income_date) : null,
    starts_at: String(s.starts_at),
    expires_at: String(s.expires_at),
    usage_count: Number(s.usage_count ?? 0),
    status: String(s.status),
    created_at: String(s.created_at),
    username: (s.profiles as { username?: string } | null)?.username ?? "",
    phone: "",
    product_name: (s.ai_products as { name?: string } | null)?.name ?? "",
    product_code: (s.ai_products as { product_code?: string } | null)?.product_code ?? "",
  }));

  const nowIso = new Date().toISOString();
  const nowTs = new Date(nowIso).getTime();

  return (
    <AdminPageFrame title="Subscription Management">
      <AdminSubscriptionsClient subscriptions={subscriptions} nowTs={nowTs} />
    </AdminPageFrame>
  );
}
