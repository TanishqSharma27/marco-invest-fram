import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "save");
    const db = createServiceSupabase();
    const dbRaw = createServiceSupabaseRaw();

    if (action === "delete") {
      await db.from("ai_products").delete().eq("id", String(body.id));
      return NextResponse.json({ ok: true, message: "AI Product removed successfully." });
    }

    if (action === "toggle") {
      const { data: curr } = await db
        .from("ai_products")
        .select("status")
        .eq("id", String(body.id))
        .single();
      const next = curr?.status === "active" ? "inactive" : "active";
      await db.from("ai_products").update({ status: next }).eq("id", String(body.id));
      return NextResponse.json({ ok: true, message: `Product set to ${next}.` });
    }

    const editId = String(body.id ?? "").trim();
    const name = String(body.name ?? "").trim();
    const price = Number(body.subscription_price ?? 0);
    const durationDays = Math.max(1, Number(body.duration_days ?? 30));

    if (!name || price <= 0) {
      return NextResponse.json({ ok: false, message: "Product name and positive price are mandatory." }, { status: 400 });
    }

    const features = String(body.features ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const basePayload = {
      name,
      category_id: String(body.category_id),
      subscription_price: price,
      original_price: Number(body.original_price ?? 0) || null,
      duration_days: durationDays,
      purchase_limit: Math.max(1, Number(body.purchase_limit ?? 10)),
      usage_limits: String(body.usage_limits ?? "Unlimited Queries").trim(),
      ai_credits_bonus: Math.max(0, Number(body.ai_credits_bonus ?? 1000)),
      short_description: String(body.short_desc ?? "").trim() || name,
      description: String(body.description ?? "").trim() || name,
      features,
      is_featured: Boolean(body.is_featured),
      is_popular: Boolean(body.is_popular),
      updated_at: new Date().toISOString(),
    };

    if (editId) {
      const { error } = await dbRaw.from("ai_products").update(basePayload).eq("id", editId);
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: `AI Module '${name}' updated successfully!` });
    }

    const code = `AI-${slug.slice(0, 5).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;
    const { error } = await dbRaw.from("ai_products").insert({
      ...basePayload,
      slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
      product_code: code,
      status: "active",
    });
    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: `New AI Module '${name}' created successfully!` });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
