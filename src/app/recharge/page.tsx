import { AppShell } from "@/components/AppShell";
import { RechargeClient } from "@/components/RechargeClient";
import { getSettingsMap, requireUser } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function RechargePage({
  searchParams,
}: {
  searchParams: Promise<{ amount?: string; item?: string }>;
}) {
  const user = await requireUser("/recharge");
  const sp = await searchParams;
  const settings = await getSettingsMap();

  const minRecharge = Number(settings.min_recharge ?? 250);
  let initialAmount = Number(sp.amount ?? 720);
  if (!Number.isFinite(initialAmount) || initialAmount < minRecharge) {
    initialAmount = minRecharge;
  }

  const itemId = (sp.item ?? "").trim();
  let linkedProduct: { id: string; name: string; ai_model: string } | null = null;
  if (itemId) {
    const db = createServiceSupabase();
    const { data } = await db
      .from("ai_products")
      .select("id, name")
      .eq("id", itemId)
      .maybeSingle();
    if (data) linkedProduct = { id: data.id, name: data.name, ai_model: "AI Model" };
  }

  return (
    <AppShell hideHeader isLoggedIn>
      <RechargeClient
        balance={Number(user.balance)}
        minRecharge={minRecharge}
        initialAmount={initialAmount}
        upiId={settings.upi_id}
        merchantName={settings.upi_merchant_name}
        orderNumber={generateOrderNumber("RCH")}
        linkedProduct={linkedProduct}
      />
    </AppShell>
  );
}
