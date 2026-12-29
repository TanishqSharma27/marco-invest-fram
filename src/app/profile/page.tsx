import { AppShell } from "@/components/AppShell";
import { ProfileClient } from "@/components/ProfileClient";
import { getUnreadNotificationCount, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const unreadNotifs = await getUnreadNotificationCount(user.id);

  return (
    <AppShell hideHeader isLoggedIn>
      <ProfileClient
        user={{
          id: user.id,
          username: user.username,
          phone: user.phone,
          avatar: user.avatar,
          vip_level: user.vip_level,
          referral_code: user.referral_code,
          balance: Number(user.balance),
          ai_credits: Number(user.ai_credits),
          total_earnings: Number(user.total_earnings),
        }}
        unreadNotifs={unreadNotifs}
      />
    </AppShell>
  );
}
