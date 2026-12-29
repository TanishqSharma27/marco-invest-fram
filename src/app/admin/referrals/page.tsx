import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminReferralsClient } from "@/components/admin/AdminReferralsClient";
import { getSettingsMap } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminReferralsPage() {
  const settings = await getSettingsMap();
  const db = createServiceSupabase();

  const [{ data: users }, { data: refs }, { data: earnings }] = await Promise.all([
    db.from("profiles").select("id, username, referral_code"),
    db.from("profiles").select("referred_by").not("referred_by", "is", null),
    db
      .from("wallet_ledger")
      .select("user_id, amount")
      .eq("entry_type", "referral_bonus")
      .eq("direction", "credit"),
  ]);

  const counts: Record<string, number> = {};
  for (const r of refs ?? []) {
    if (r.referred_by) counts[r.referred_by] = (counts[r.referred_by] ?? 0) + 1;
  }
  const earnedMap: Record<string, number> = {};
  for (const e of earnings ?? []) {
    earnedMap[e.user_id] = (earnedMap[e.user_id] ?? 0) + Number(e.amount);
  }

  const topReferrers = (users ?? [])
    .map((u) => ({
      id: u.id,
      username: u.username,
      phone: "",
      referral_code: u.referral_code,
      total_earnings: earnedMap[u.id] ?? 0,
      invite_count: counts[u.id] ?? 0,
    }))
    .sort((a, b) => b.invite_count - a.invite_count || b.total_earnings - a.total_earnings)
    .slice(0, 10);

  return (
    <AdminPageFrame title="Referral Management">
      <AdminReferralsClient
        l1={settings.referral_l1_pct}
        l2={settings.referral_l2_pct}
        l3={settings.referral_l3_pct}
        topReferrers={topReferrers}
      />
    </AdminPageFrame>
  );
}
