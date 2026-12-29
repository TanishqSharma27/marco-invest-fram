import { AppShell } from "@/components/AppShell";
import { ReferralClient } from "@/components/ReferralClient";
import { getSettingsMap, requireUser } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ReferralPage() {
  const user = await requireUser("/referral");
  const settings = await getSettingsMap();
  const db = createServiceSupabase();

  const { count } = await db
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("referred_by", user.id);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const myCode = user.referral_code || `MARCO${user.id.slice(0, 6).toUpperCase()}`;
  const refLink = `${appUrl.replace(/\/$/, "")}/register?ref=${encodeURIComponent(myCode)}`;

  return (
    <AppShell hideHeader isLoggedIn>
      <ReferralClient
        myCode={myCode}
        refLink={refLink}
        l1Pct={settings.referral_l1_pct}
        l2Pct={settings.referral_l2_pct}
        l3Pct={settings.referral_l3_pct}
        directInvites={count ?? 0}
        totalEarnings={Number(user.total_earnings)}
      />
    </AppShell>
  );
}
