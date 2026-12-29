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
    const action = String(body.action ?? "reply");
    const id = String(body.id ?? "");
    const db = createServiceSupabase();

    if (action === "close") {
      await db.from("support_tickets").update({ status: "closed", updated_at: new Date().toISOString() }).eq("id", id);
      return NextResponse.json({ ok: true, message: "Ticket closed." });
    }

    const reply = String(body.admin_reply ?? "").trim();
    if (!reply) return NextResponse.json({ ok: false, message: "Reply message is required." }, { status: 400 });

    const { data: ticket } = await db
      .from("support_tickets")
      .select("user_id, ticket_number")
      .eq("id", id)
      .single();

    if (!ticket) return NextResponse.json({ ok: false, message: "Ticket not found." }, { status: 404 });

    await db.from("support_messages").insert({
      ticket_id: id,
      sender_id: admin.user_id,
      sender_role: "admin",
      body: reply,
    });

    await db
      .from("support_tickets")
      .update({ status: "answered", updated_at: new Date().toISOString() })
      .eq("id", id);

    await db.from("notifications").insert({
      user_id: ticket.user_id,
      title: `💬 Reply Received on Ticket #${ticket.ticket_number}`,
      message: `Our support agent has answered your inquiry: ${reply.slice(0, 100)}...`,
      type: "info",
      link_url: "/support",
    });

    return NextResponse.json({ ok: true, message: "Ticket reply sent to customer!" });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
