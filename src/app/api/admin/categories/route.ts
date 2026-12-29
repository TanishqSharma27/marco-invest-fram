import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "create");
    const db = createServiceSupabase();

    if (action === "toggle") {
      const { data: curr } = await db
        .from("ai_categories")
        .select("is_active")
        .eq("id", String(body.id))
        .single();
      const next = !curr?.is_active;
      await db.from("ai_categories").update({ is_active: next }).eq("id", String(body.id));
      return NextResponse.json({ ok: true, message: `Category set to ${next ? "active" : "inactive"}.` });
    }

    const name = String(body.name ?? "").trim();
    if (!name) return NextResponse.json({ ok: false, message: "Category name is mandatory." }, { status: 400 });
    const rawSlug = String(body.slug ?? "").trim();
    const slug = rawSlug || name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");

    const { error } = await db.from("ai_categories").insert({
      name,
      slug,
      icon: String(body.icon ?? "sparkles").trim() || "sparkles",
      description: String(body.description ?? "").trim() || null,
      is_active: true,
    });

    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: `Category '${name}' created successfully!` });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
