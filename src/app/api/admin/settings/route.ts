import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

const PRIVATE_KEYS = new Set(["upi_id", "upi_merchant_name"]);

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const entries = body.settings as Record<string, string>;
    if (!entries || typeof entries !== "object") {
      return NextResponse.json({ ok: false, message: "Invalid settings payload." }, { status: 400 });
    }

    const db = createServiceSupabase();
    const pubRows: Array<{ key: string; value: string; updated_at: string }> = [];
    const privRows: Array<{ key: string; value: string; updated_by: string; updated_at: string }> = [];
    const now = new Date().toISOString();

    for (const [key, value] of Object.entries(entries)) {
      if (PRIVATE_KEYS.has(key)) {
        privRows.push({ key, value: String(value ?? ""), updated_by: admin.user_id, updated_at: now });
      } else {
        pubRows.push({ key, value: String(value ?? ""), updated_at: now });
      }
    }

    if (pubRows.length > 0) {
      const { error } = await db.from("public_settings").upsert(pubRows, { onConflict: "key" });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
    if (privRows.length > 0) {
      const { error } = await db.from("private_settings").upsert(privRows, { onConflict: "key" });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }

    await db.from("admin_audit_logs").insert({
      actor_id: admin.user_id,
      action: "settings_updated",
      target_table: "public_settings",
      target_id: "global",
      metadata: { keys: Object.keys(entries) },
    });

    return NextResponse.json({ ok: true, message: "Settings updated successfully!" });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
