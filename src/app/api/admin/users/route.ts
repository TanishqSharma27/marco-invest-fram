import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "adjust") {
      const supabase = await createServerSupabase();
      const { data, error } = await supabase.rpc("admin_adjust_wallet", {
        p_target_user_id: String(body.user_id),
        p_direction: body.adjust_type === "debit" ? "debit" : "credit",
        p_amount: Number(body.amount),
        p_description: String(body.reason ?? "Admin manual adjustment").slice(0, 200),
        p_idempotency_key: `ADM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: "User balance adjusted successfully!", data });
    }

    if (action === "status") {
      const st = String(body.status ?? "active");
      if (!["active", "suspended", "banned"].includes(st)) {
        return NextResponse.json({ ok: false, message: "Invalid status." }, { status: 400 });
      }
      const db = createServiceSupabase();
      await db.from("profiles").update({ status: st }).eq("id", String(body.user_id));
      await db.from("admin_audit_logs").insert({
        actor_id: admin.user_id,
        action: `user_status_${st}`,
        target_table: "profiles",
        target_id: String(body.user_id),
        metadata: { status: st },
      });
      return NextResponse.json({ ok: true, message: `User status updated to ${st}.` });
    }

    return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
