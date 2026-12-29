import { redirect } from "next/navigation";
import {
  createServerSupabase,
  createServiceSupabase,
  createServiceSupabaseRaw,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type { AdminUserRow, UserRow } from "@/lib/types";

function jsonToText(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  return JSON.stringify(val);
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const defaults: Record<string, string> = {
    site_name: "Marco AI Tools",
    site_domain: "ai-tool.marcoinvestfam.in",
    site_tagline: "Your AI. Your Tools. Your Growth.",
    currency_symbol: "₹",
    min_recharge: "250",
    min_withdrawal: "120",
    withdrawal_fee_pct: "10",
    upi_id: "paytmqr2810050501011j0y9c0g0912@paytm",
    upi_merchant_name: "Marco AI Tools Tech",
    referral_l1_pct: "10",
    referral_l2_pct: "3",
    referral_l3_pct: "1",
    support_telegram: "https://t.me/Marco_AI_Support",
    support_channel: "https://t.me/Marco_AI_Channel",
    support_email: "support@marcoinvestfam.in",
    notice_popup_enabled: "1",
    notice_popup_title: "Welcome To Marco AI Tools",
    notice_popup_content:
      "Activate AI model clusters powered by GPT-4o, Claude 3.5 Sonnet, Gemini 2.0, and Sora Video AI. Earn daily automated returns & spin daily rewards!",
  };

  if (!isServerSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return defaults;
  }

  try {
    const db = createServiceSupabase();
    const [{ data: pub }, { data: priv }] = await Promise.all([
      db.from("public_settings").select("key, value"),
      db.from("private_settings").select("key, value"),
    ]);
    for (const row of pub ?? []) {
      defaults[row.key] = jsonToText(row.value);
    }
    for (const row of priv ?? []) {
      defaults[row.key] = jsonToText(row.value);
    }
  } catch {
    // Fallback to defaults if DB unreachable
  }
  return defaults;
}

export async function getCurrentUser(): Promise<UserRow | null> {
  if (!isServerSupabaseConfigured()) return null;
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return null;

    const db = createServiceSupabase();
    const { data: profile } = await db
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (!profile || profile.status === "banned" || profile.status === "suspended") {
      return null;
    }

    // Best-effort daily income settlement once migration 20261228000700 is applied
    try {
      await createServiceSupabaseRaw().rpc("process_daily_income", {
        p_user_id: profile.id,
      });
    } catch {
      // Non-fatal until additive migration is applied
    }

    const [{ data: wallet }, { data: ledgerCredits }, { data: wdRows }] =
      await Promise.all([
        db
          .from("wallet_accounts")
          .select("available_balance, ai_credits")
          .eq("user_id", profile.id)
          .maybeSingle(),
        db
          .from("wallet_ledger")
          .select("amount, entry_type")
          .eq("user_id", profile.id)
          .eq("direction", "credit")
          .in("entry_type", ["daily_income", "referral_bonus", "lucky_spin"]),
        db
          .from("withdrawal_requests")
          .select("amount")
          .eq("user_id", profile.id)
          .in("status", ["pending", "under_review", "approved", "processed"]),
      ]);

    const totalEarnings = (ledgerCredits ?? []).reduce(
      (sum, r) => sum + Number(r.amount),
      0
    );
    const totalWithdrawn = (wdRows ?? []).reduce(
      (sum, r) => sum + Number(r.amount),
      0
    );
    const profExtra = profile as unknown as { phone?: string; vip_level?: string };

    return {
      id: profile.id,
      username: profile.username,
      email: authUser.email ?? "",
      phone: profExtra.phone ?? String(authUser.user_metadata?.phone ?? "") ?? "",
      balance: Number(wallet?.available_balance ?? 0),
      ai_credits: Number(wallet?.ai_credits ?? 0),
      total_earnings: totalEarnings,
      total_withdrawn: totalWithdrawn,
      referral_code: profile.referral_code,
      referred_by: profile.referred_by,
      vip_level: profExtra.vip_level ?? "VIP0",
      status: profile.status,
      avatar: profile.avatar_url || "/assets/images/avatar-default.svg",
      created_at: profile.created_at,
      updated_at: profile.updated_at,
    };
  } catch {
    return null;
  }
}

export async function requireUser(redirectPath = "/"): Promise<UserRow> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(redirectPath)}`);
  }
  return user;
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  if (!isServerSupabaseConfigured()) return 0;
  try {
    const db = createServiceSupabase();
    const [{ data: notifs }, { data: reads }] = await Promise.all([
      db
        .from("notifications")
        .select("id")
        .or(`user_id.eq.${userId},user_id.is.null`),
      db.from("notification_reads").select("notification_id").eq("user_id", userId),
    ]);
    const readSet = new Set((reads ?? []).map((r) => r.notification_id));
    return (notifs ?? []).filter((n) => !readSet.has(n.id)).length;
  } catch {
    return 0;
  }
}

export async function getCurrentAdmin(): Promise<AdminUserRow | null> {
  if (!isServerSupabaseConfigured()) return null;
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return null;

    const db = createServiceSupabase();
    const { data: membership } = await db
      .from("admin_memberships")
      .select("id, user_id, role, status")
      .eq("user_id", authUser.id)
      .eq("status", "active")
      .maybeSingle();

    if (!membership) return null;

    const { data: profile } = await db
      .from("profiles")
      .select("username")
      .eq("id", authUser.id)
      .maybeSingle();

    return {
      id: membership.id,
      user_id: membership.user_id,
      username: profile?.username ?? authUser.email ?? "Admin",
      email: authUser.email ?? "",
      role: membership.role,
      status: membership.status,
      must_change_password: Boolean(authUser.user_metadata?.must_change_password),
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(options?: {
  allowPasswordChange?: boolean;
}): Promise<AdminUserRow> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (admin.must_change_password && !options?.allowPasswordChange) {
    redirect("/admin/change-password");
  }
  return admin;
}
