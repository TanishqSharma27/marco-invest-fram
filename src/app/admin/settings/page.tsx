import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { getSettingsMap } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSettingsMap();
  return (
    <AdminPageFrame title="Website Settings">
      <AdminSettingsClient initial={settings} />
    </AdminPageFrame>
  );
}
