import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminSubscriptionsClient, type AdminSubItem } from "@/components/admin/AdminSubscriptionsClient";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const sp = await searchParams;
  const filter = ["all", "active", "expired", "cancelled"].includes(sp.filter ?? "all")
    ? sp.filter ?? "all"
    : "all";

  const db = createServiceSupabase();
  let query = db
    .from("subscriptions")
    .select("*, profiles(username), ai_products(name, product_code)")
    .order("created_at", { ascending: false });
  if (filter !== "all") query = query.eq("status", filter);

  const { data } = await query;

  const subscriptions: AdminSubItem[] = (data ?? []).map((s: Record<string, unknown>) => ({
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
    next_income_at: s.next_income_at ? String(s.next_income_at) : null,
    last_income_error: s.last_income_error ? String(s.last_income_error) : null,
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

  const nowTs = new Date(new Date().toISOString()).getTime();

  return (
    <AdminPageFrame title="Subscription Management">
      <AdminSubscriptionsClient subscriptions={subscriptions} filter={filter} nowTs={nowTs} />
    </AdminPageFrame>
  );
}
