import { AppShell } from "@/components/AppShell";
import { SpinClient } from "@/components/SpinClient";
import { requireUser } from "@/lib/auth";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function SpinPage() {
  const user = await requireUser("/spin");
  const db = createServiceSupabase();
  const today = new Date().toISOString().slice(0, 10);

  const { count: activePlans } = await db
    .from("subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "active");

  let spun = 0;
  try {
    const { count: spunToday } = await createServiceSupabaseRaw()
      .from("lucky_spins")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("spun_date", today);
    spun = spunToday ?? 0;
  } catch {
    spun = 0;
  }

  const active = activePlans ?? 0;
  const chancesLeft = active > 0 && spun === 0 ? 1 : 0;

  return (
    <AppShell hideHeader isLoggedIn>
      <SpinClient initialChances={chancesLeft} activePlans={active} spunToday={spun} />
    </AppShell>
  );
}
