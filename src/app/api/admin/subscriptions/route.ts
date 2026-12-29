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
    const action = String(body.action ?? "");
    const id = String(body.id ?? "");
    const db = createServiceSupabase();

    if (action === "extend") {
      const { data: sub } = await db
        .from("subscriptions")
        .select("expires_at")
        .eq("id", id)
        .single();
      const base = sub?.expires_at ? new Date(sub.expires_at) : new Date();
      base.setDate(base.getDate() + 30);
      await db
        .from("subscriptions")
        .update({ expires_at: base.toISOString(), status: "active" })
        .eq("id", id);
      return NextResponse.json({ ok: true, message: "Subscription extended by 30 days." });
    }

    if (action === "cancel") {
      await db.from("subscriptions").update({ status: "cancelled" }).eq("id", id);
      return NextResponse.json({ ok: true, message: "Subscription cancelled." });
    }

    return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
