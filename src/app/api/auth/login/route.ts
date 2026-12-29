import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabase,
  createServiceSupabase,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(req: Request) {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, message: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and keys to .env.local." },
      { status: 503 }
    );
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

    const email = parsed.data.email.trim().toLowerCase();
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { ok: false, message: error?.message || "Invalid email address or password." },
        { status: 401 }
      );
    }

    // Check profile using the authenticated user's session (respects RLS)
    let { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("id, username, status")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json(
        { ok: false, message: `Profile lookup error: ${profErr.message}` },
        { status: 500 }
      );
    }

    // Backfill profile & wallet for pre-trigger auth.users accounts created before migration 0008
    if (!profile) {
      const db = createServiceSupabase();
      const meta = data.user.user_metadata ?? {};
      const fullName =
        String(meta.full_name || meta.username || data.user.email?.split("@")[0] || "Marco User")
          .trim()
          .slice(0, 60);
      const rawPhone = String(meta.phone ?? "").trim() || null;
      const myRefCode = `MARCO${data.user.id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: backfillErr } = await (db as any).from("profiles").upsert(
        {
          id: data.user.id,
          username: fullName,
          phone: rawPhone,
          referral_code: myRefCode,
          status: "active",
          avatar_url: "/assets/images/avatar-default.svg",
        },
        { onConflict: "id" }
      );

      if (backfillErr) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { ok: false, message: `Could not initialize profile: ${backfillErr.message}` },
          { status: 500 }
        );
      }

      await db.from("wallet_accounts").upsert(
        {
          user_id: data.user.id,
          available_balance: 0,
          pending_balance: 0,
          ai_credits: 500,
          currency_code: "INR",
        },
        { onConflict: "user_id", ignoreDuplicates: true }
      );

      const retry = await supabase
        .from("profiles")
        .select("id, username, status")
        .eq("id", data.user.id)
        .maybeSingle();
      profile = retry.data;
      profErr = retry.error;

      if (profErr || !profile) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { ok: false, message: profErr?.message || "Profile record could not be loaded after initialization." },
          { status: 500 }
        );
      }
    }

    if (profile.status === "banned" || profile.status === "suspended") {
      await supabase.auth.signOut();
      return NextResponse.json(
        { ok: false, message: `Your account has been ${profile.status}. Contact support.` },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Welcome back, ${profile.username}!`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Login service error." },
      { status: 500 }
    );
  }
}
