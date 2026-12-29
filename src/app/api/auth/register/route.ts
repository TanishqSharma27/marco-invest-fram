import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabase,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";

const schema = z.object({
  username: z.string().trim().min(2, "Full name is required.").max(60),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Contact phone number must be a valid 10-digit number starting with 6, 7, 8 or 9."),
  password: z.string().min(6, "Password must be at least 6 characters long.").max(64),
  confirmPassword: z.string(),
  refBy: z.string().trim().max(20).optional().default(""),
  agreeTerms: z.boolean().refine((v) => v === true, "Please accept the Terms & Conditions."),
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

    const { username, password, confirmPassword, refBy, phone } = parsed.data;
    const email = parsed.data.email.trim().toLowerCase();

    if (password !== confirmPassword) {
      return NextResponse.json({ ok: false, message: "Passwords do not match." }, { status: 400 });
    }

    // Native Supabase Email + Password registration.
    // Profile & wallet_accounts are created automatically by PostgreSQL trigger handle_new_auth_user().
    // No duplicate direct INSERT into public.profiles from the API.
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: username,
          phone,
          ...(refBy ? { referral_code: refBy } : {}),
        },
      },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      const isDuplicate = lower.includes("already") || lower.includes("registered") || lower.includes("exists");
      return NextResponse.json(
        {
          ok: false,
          message: isDuplicate
            ? "This email address is already registered. Please login."
            : error.message,
        },
        { status: isDuplicate ? 409 : 400 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        { ok: false, message: "Registration failed. Please try again." },
        { status: 500 }
      );
    }

    // Supabase returns a user with empty identities array when email already exists and confirmations are on
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return NextResponse.json(
        { ok: false, message: "This email address is already registered. Please login." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(data.session),
      message: data.session
        ? "Registration successful! Welcome to Marco AI Tools."
        : "Account created! Please check your email to confirm your account before signing in.",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Registration error." },
      { status: 500 }
    );
  }
}
