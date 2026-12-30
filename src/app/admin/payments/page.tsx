import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminPaymentsClient } from "@/components/admin/AdminPaymentsClient";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { PaymentRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const filter = ["all", "pending", "approved", "rejected"].includes(sp.filter ?? "all")
    ? sp.filter ?? "all"
    : "all";
  const fromDate = (sp.from ?? "").trim();
  const toDate = (sp.to ?? "").trim();
  const db = createServiceSupabase();

  let query = db
    .from("payments")
    .select("*, profiles(username), orders(order_number, order_type)")
    .order("created_at", { ascending: false });
  if (filter !== "all") query = query.eq("verification_status", filter);
  if (fromDate) query = query.gte("created_at", `${fromDate}T00:00:00.000Z`);
  if (toDate) query = query.lte("created_at", `${toDate}T23:59:59.999Z`);

  const [{ data }, { count: pendingCount }, { data: allAmounts }] = await Promise.all([
    query,
    db.from("payments").select("id", { count: "exact", head: true }).eq("verification_status", "pending"),
    db.from("payments").select("amount, verification_status"),
  ]);

  const totals = (allAmounts ?? []).reduce(
    (acc, r) => {
      const amt = Number(r.amount ?? 0);
      if (r.verification_status === "approved") acc.approved += amt;
      else if (r.verification_status === "pending") acc.pending += amt;
      else if (r.verification_status === "rejected") acc.rejected += amt;
      return acc;
    },
    { approved: 0, pending: 0, rejected: 0 }
  );

  const payments: PaymentRow[] = (data ?? []).map((p: Record<string, unknown>) => ({
    id: String(p.id),
    payment_number: String(p.payment_number),
    order_id: String(p.order_id),
    user_id: String(p.user_id),
    amount: Number(p.amount ?? 0),
    payment_method: String(p.payment_method ?? "UPI_QR"),
    utr_number: String(p.payment_reference ?? ""),
    receipt_image: (p.receipt_storage_path as string | null) ?? null,
    verification_status: String(p.verification_status),
    admin_note: (p.admin_remarks as string | null) ?? null,
    verified_by: (p.verified_by as string | null) ?? null,
    verified_at: (p.verified_at as string | null) ?? null,
    created_at: String(p.created_at),
    username: (p.profiles as { username?: string } | null)?.username ?? "",
    phone: "",
    order_number: (p.orders as { order_number?: string } | null)?.order_number ?? "",
    item_type: (p.orders as { order_type?: string } | null)?.order_type ?? "",
  }));

  return (
    <AdminPageFrame title="Deposit & Payment Verification">
      <AdminPaymentsClient
        payments={payments}
        filter={filter}
        fromDate={fromDate}
        toDate={toDate}
        pendingCount={pendingCount ?? 0}
        totals={totals}
      />
    </AdminPageFrame>
  );
}
