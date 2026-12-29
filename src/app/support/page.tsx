import { AppShell } from "@/components/AppShell";
import { SupportClient } from "@/components/SupportClient";
import { getCurrentUser, getSettingsMap } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { SupportTicketRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettingsMap()]);

  let tickets: SupportTicketRow[] = [];
  if (user) {
    const db = createServiceSupabase();
    const { data: ticketRows } = await db
      .from("support_tickets")
      .select("*, support_messages(body, sender_role, created_at)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    tickets = (ticketRows ?? []).map((t: Record<string, unknown>) => {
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
      };
    });
  }

  return (
    <AppShell hideHeader isLoggedIn={Boolean(user)}>
      <SupportClient
        isLoggedIn={Boolean(user)}
        telegramLink={settings.support_telegram}
        supportEmail={settings.support_email}
        tickets={tickets}
      />
    </AppShell>
  );
}
