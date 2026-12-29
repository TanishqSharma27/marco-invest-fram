import { AdminShell } from "@/components/AdminShell";
import { requireAdmin } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

export async function AdminPageFrame({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const db = createServiceSupabase();

  const [{ count: pendingPayments }, { count: pendingWithdrawals }, { count: openTickets }] =
    await Promise.all([
      db.from("payments").select("id", { count: "exact", head: true }).eq("verification_status", "pending"),
      db.from("withdrawal_requests").select("id", { count: "exact", head: true }).in("status", ["pending", "under_review"]),
      db.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
    ]);

  return (
    <AdminShell
      title={title}
      adminUsername={admin.username}
      pendingPayments={pendingPayments ?? 0}
      pendingWithdrawals={pendingWithdrawals ?? 0}
      openTickets={openTickets ?? 0}
    >
      {children}
    </AdminShell>
  );
}
