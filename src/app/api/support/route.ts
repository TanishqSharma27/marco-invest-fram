import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

const schema = z.object({
  category: z.string().trim().min(1).max(60),
  subject: z.string().trim().min(1, "Please provide a subject.").max(150),
  message: z.string().trim().min(1, "Please provide message details.").max(2000),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Please sign in to submit a support ticket." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Please provide both subject and message details." },
        { status: 400 }
      );
    }

    const ticketNum = `TCK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const db = createServiceSupabase();
    const { data: ticket, error } = await db
      .from("support_tickets")
      .insert({
        ticket_number: ticketNum,
        user_id: user.id,
        subject: parsed.data.subject,
        category: parsed.data.category,
        status: "open",
      })
      .select("id")
      .single();

    if (error || !ticket) {
      return NextResponse.json({ ok: false, message: error?.message ?? "Failed to create ticket." }, { status: 500 });
    }

    await db.from("support_messages").insert({
      ticket_id: ticket.id,
      sender_id: user.id,
      sender_role: "user",
      body: parsed.data.message,
    });

    return NextResponse.json({
      ok: true,
      ticket_number: ticketNum,
      message: `Support ticket submitted! Ticket ID: ${ticketNum}`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Submission failed." },
      { status: 500 }
    );
  }
}
