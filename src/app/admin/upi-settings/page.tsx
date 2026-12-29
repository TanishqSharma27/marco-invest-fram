import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminUpiSettingsClient } from "@/components/admin/AdminUpiSettingsClient";
import { getSettingsMap } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminUpiSettingsPage() {
  const settings = await getSettingsMap();
  return (
    <AdminPageFrame title="UPI Gateway Settings">
      <AdminUpiSettingsClient
        initialUpiId={settings.upi_id}
        initialMerchant={settings.upi_merchant_name}
        initialMinRecharge={settings.min_recharge}
      />
    </AdminPageFrame>
  );
}
