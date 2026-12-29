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
    const title = String(body.title ?? "").trim();
    const message = String(body.message ?? "").trim();
    const type = ["info", "success", "warning", "alert"].includes(body.type) ? body.type : "info";
    const linkUrl = String(body.link_url ?? "").trim() || null;
    const recipient = String(body.recipient ?? "all");

    if (!title || !message) {
      return NextResponse.json({ ok: false, message: "Title and Message are required." }, { status: 400 });
    }

    const db = createServiceSupabase();
    const { error } = await db.from("notifications").insert({
      user_id: recipient === "all" ? null : recipient,
      title,
      message,
      type,
      link_url: linkUrl,
      created_by: admin.user_id,
    });

    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Notification dispatched successfully!" });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
