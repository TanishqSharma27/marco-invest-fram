import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminWithdrawalsClient } from "@/components/admin/AdminWithdrawalsClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { WithdrawalRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminWithdrawalsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const sp = await searchParams;
  const filter = ["all", "pending", "processed", "rejected"].includes(sp.filter ?? "all")
    ? sp.filter ?? "all"
    : "all";
  const db = createServiceSupabase();

  let query = db
    .from("withdrawal_requests")
    .select("*, profiles(username)")
    .order("created_at", { ascending: false });
  if (filter === "pending") query = query.in("status", ["pending", "under_review"]);
  if (filter === "processed") query = query.in("status", ["approved", "processed"]);
  if (filter === "rejected") query = query.eq("status", "rejected");

  const [{ data }, { count: pendingCount }] = await Promise.all([
    query,
    db.from("withdrawal_requests").select("id", { count: "exact", head: true }).in("status", ["pending", "under_review"]),
  ]);

  const withdrawals: WithdrawalRow[] = (data ?? []).map((w: Record<string, unknown>) => ({
    id: String(w.id),
    withdrawal_number: String(w.withdrawal_number),
    user_id: String(w.user_id),
    amount: Number(w.amount ?? 0),
    fee_amount: Number(w.fee_amount ?? 0),
    net_amount: Number(w.net_amount ?? 0),
    payout_method: String(w.payout_method),
    payout_destination_ref: (w.payout_destination_ref as string | null) ?? null,
    status: String(w.status),
    admin_remarks: (w.admin_remarks as string | null) ?? null,
    processed_by: (w.processed_by as string | null) ?? null,
    processed_at: (w.processed_at as string | null) ?? null,
    created_at: String(w.created_at),
    username: (w.profiles as { username?: string } | null)?.username ?? "",
    phone: "",
  }));

  return (
    <AdminPageFrame title="Withdrawal Requests">
      <AdminWithdrawalsClient
        withdrawals={withdrawals}
        filter={filter}
        pendingCount={pendingCount ?? 0}
      />
    </AdminPageFrame>
  );
}
