import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminNotificationsClient } from "@/components/admin/AdminNotificationsClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { NotificationRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const db = createServiceSupabase();
  const [{ data: users }, { data: notifs }] = await Promise.all([
    db.from("profiles").select("id, username").order("username", { ascending: true }).limit(200),
    db.from("notifications").select("*, profiles(username)").order("created_at", { ascending: false }).limit(30),
  ]);

  const notifications: NotificationRow[] = (notifs ?? []).map((n: Record<string, unknown>) => ({
    id: String(n.id),
    user_id: n.user_id ? String(n.user_id) : null,
    title: String(n.title),
    message: String(n.message),
    type: String(n.type),
    is_read: false,
    link_url: (n.link_url as string | null) ?? null,
    created_at: String(n.created_at),
    target_username: (n.profiles as { username?: string } | null)?.username ?? null,
  }));

  return (
    <AdminPageFrame title="Broadcast Notifications">
      <AdminNotificationsClient
        users={(users ?? []).map((u) => ({ id: u.id, username: u.username, phone: "" }))}
        notifications={notifications}
      />
    </AdminPageFrame>
  );
}
