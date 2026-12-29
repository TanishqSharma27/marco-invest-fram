import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabase,
  createServiceSupabase,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";

const schema = z.object({
  username: z.string().trim().min(1, "Enter administrator email or username."),
  password: z.string().min(1, "Enter administrator password."),
});

export async function POST(req: Request) {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, message: "Supabase is not configured. Add credentials to .env.local." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid credentials." },
        { status: 400 }
      );
    }

    const db = createServiceSupabase();
    let email = parsed.data.username;

    // Allow logging in with either email or profiles.username
    if (!email.includes("@")) {
      const { data: prof } = await db
        .from("profiles")
        .select("id")
        .eq("username", parsed.data.username)
        .maybeSingle();
      if (!prof) {
        return NextResponse.json(
          { ok: false, message: "Invalid administrator credentials or account disabled." },
          { status: 401 }
        );
      }
      const { data: authLookup } = await db.auth.admin.getUserById(prof.id);
      if (!authLookup.user?.email) {
        return NextResponse.json(
          { ok: false, message: "Invalid administrator credentials or account disabled." },
          { status: 401 }
        );
      }
      email = authLookup.user.email;
    }

    const supabase = await createServerSupabase();
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (authErr || !authData.user) {
      return NextResponse.json(
        { ok: false, message: "Invalid administrator credentials or account disabled." },
        { status: 401 }
      );
    }

    const { data: membership } = await db
      .from("admin_memberships")
      .select("id, role, status")
      .eq("user_id", authData.user.id)
      .eq("status", "active")
      .maybeSingle();

    if (!membership) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { ok: false, message: "Access denied. No active admin membership found." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      mustChangePassword: Boolean(authData.user.user_metadata?.must_change_password),
      username: authData.user.email ?? parsed.data.username,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Authentication error." },
      { status: 500 }
    );
  }
}
