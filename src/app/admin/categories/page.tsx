import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { AiCategoryRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const db = createServiceSupabase();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    db.from("ai_categories").select("*").order("sort_order", { ascending: true }),
    db.from("ai_products").select("category_id"),
  ]);

  const counts: Record<string, number> = {};
  for (const p of prods ?? []) counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;

  const categories: AiCategoryRow[] = (cats ?? []).map((c) => ({
    ...c,
    status: c.is_active ? "active" : "inactive",
    product_count: counts[c.id] ?? 0,
  }));

  return (
    <AdminPageFrame title="AI Categories">
      <AdminCategoriesClient categories={categories} />
    </AdminPageFrame>
  );
}
