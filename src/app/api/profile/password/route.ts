import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

const schema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(6, "New password must be at least 6 characters.").max(64),
  confirm_password: z.string(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input." },
        { status: 400 }
      );
    }

    if (parsed.data.new_password !== parsed.data.confirm_password) {
      return NextResponse.json({ ok: false, message: "New passwords do not match." }, { status: 400 });
    }

    if (!user.email) {
      return NextResponse.json({ ok: false, message: "No email address associated with this account." }, { status: 400 });
    }

    const supabase = await createServerSupabase();
    const { error: checkErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.current_password,
    });

    if (checkErr) {
      return NextResponse.json({ ok: false, message: "Current password is incorrect." }, { status: 400 });
    }

    const { error: updErr } = await supabase.auth.updateUser({
      password: parsed.data.new_password,
    });

    if (updErr) {
      return NextResponse.json({ ok: false, message: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: "Password updated successfully!" });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
