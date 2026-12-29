import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";

const schema = z.object({
  new_password: z.string().min(8, "New administrator password must be at least 8 characters long.").max(64),
  confirm_password: z.string(),
});

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid password." },
        { status: 400 }
      );
    }

    if (parsed.data.new_password !== parsed.data.confirm_password) {
      return NextResponse.json({ ok: false, message: "Passwords do not match." }, { status: 400 });
    }

    const supabase = await createServerSupabase();
    const { error: updErr } = await supabase.auth.updateUser({
      password: parsed.data.new_password,
      data: { must_change_password: false },
    });

    if (updErr) {
      return NextResponse.json({ ok: false, message: updErr.message }, { status: 500 });
    }

    const db = createServiceSupabase();
    await db.from("admin_audit_logs").insert({
      actor_id: admin.user_id,
      action: "admin_password_changed",
      target_table: "admin_memberships",
      target_id: admin.id,
      metadata: {},
    });

    return NextResponse.json({ ok: true, message: "Your password has been changed securely." });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Failed to update password." },
      { status: 500 }
    );
  }
}
