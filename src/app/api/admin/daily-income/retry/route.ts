import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

export async function POST() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const dbRaw = createServiceSupabaseRaw();
    const { data, error } = await dbRaw.rpc("process_due_daily_income", {
      p_trigger_source: "admin_retry",
      p_triggered_by: admin.user_id,
      p_limit: 500,
    });

    if (error) {
      return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }

    const db = createServiceSupabaseRaw();
    await db.from("admin_audit_logs").insert({
      actor_id: admin.user_id,
      action: "daily_income_manual_retry",
      target_table: "daily_income_runs",
      target_id: String((data as { run_id?: string } | null)?.run_id ?? ""),
      metadata: (data ?? {}) as Record<string, unknown>,
    });

    return NextResponse.json({
      ok: true,
      message: "Daily income processing executed safely with duplicate protection.",
      data,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Error." },
      { status: 500 }
    );
  }
}
