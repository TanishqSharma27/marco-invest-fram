import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminSupportClient } from "@/components/admin/AdminSupportClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { SupportTicketRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const db = createServiceSupabase();
  const { data } = await db
    .from("support_tickets")
    .select("*, profiles(username), support_messages(body, sender_role, created_at)")
    .order("created_at", { ascending: false });

  const tickets: SupportTicketRow[] = (data ?? []).map((t: Record<string, unknown>) => {
    const msgs = Array.isArray(t.support_messages)
      ? (t.support_messages as Array<{ body: string; sender_role: string; created_at: string }>)
      : [];
    const sorted = [...msgs].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const userMsg = sorted.find((m) => m.sender_role === "user")?.body ?? "";
    const adminReply = [...sorted].reverse().find((m) => m.sender_role === "admin")?.body ?? null;
    return {
      id: String(t.id),
      ticket_number: String(t.ticket_number),
      user_id: String(t.user_id),
      subject: String(t.subject),
      category: String(t.category),
      message: userMsg,
      admin_reply: adminReply,
      status: String(t.status),
      created_at: String(t.created_at),
      updated_at: String(t.updated_at),
      username: (t.profiles as { username?: string } | null)?.username ?? "",
      phone: "",
    };
  });

  return (
    <AdminPageFrame title="Customer Support Desk">
      <AdminSupportClient tickets={tickets} />
    </AdminPageFrame>
  );
}
