import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "");
    const id = String(body.id ?? "");
    const db = createServiceSupabase();

    if (action === "review") {
      const { data: wd } = await db
        .from("withdrawal_requests")
        .select("id, user_id")
        .eq("id", id)
        .eq("status", "pending")
        .maybeSingle();
      if (wd) {
        await db
          .from("withdrawal_requests")
          .update({ status: "under_review", admin_remarks: "Under finance review" })
          .eq("id", id);
        await db.from("admin_audit_logs").insert({
          actor_id: admin.user_id,
          action: "withdrawal_under_review",
          target_table: "withdrawal_requests",
          target_id: id,
          metadata: { previous_status: "pending", new_status: "under_review", user_id: wd.user_id },
        });
        await db.from("notifications").insert({
          user_id: wd.user_id,
          title: "🔍 Withdrawal Under Review",
          message: "Your payout request is now under review by our finance team.",
          type: "info",
          link_url: "/withdraw",
        });
      }
      return NextResponse.json({ ok: true, message: "Withdrawal marked as Under Review." });
    }

    if (action === "approve") {
      const { data: wd } = await db
        .from("withdrawal_requests")
        .select("id, user_id")
        .eq("id", id)
        .in("status", ["pending", "under_review"])
        .maybeSingle();
      if (wd) {
        await db
          .from("withdrawal_requests")
          .update({ status: "approved", admin_remarks: "Approved - queued for bank/UPI transfer", processed_by: admin.user_id })
          .eq("id", id);
        await db.from("admin_audit_logs").insert({
          actor_id: admin.user_id,
          action: "withdrawal_approved",
          target_table: "withdrawal_requests",
          target_id: id,
          metadata: { new_status: "approved", user_id: wd.user_id },
        });
        await db.from("notifications").insert({
          user_id: wd.user_id,
          title: "✓ Withdrawal Approved",
          message: "Your payout request has been approved and queued for transfer.",
          type: "success",
          link_url: "/withdraw",
        });
      }
      return NextResponse.json({ ok: true, message: "Withdrawal approved and queued for processing." });
    }

    if (action === "process") {
      const payoutRef = String(
        body.payout_ref ?? `BANK-TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const { data: wd } = await db
        .from("withdrawal_requests")
        .select("id, user_id, amount, net_amount")
        .eq("id", id)
        .in("status", ["pending", "under_review", "approved"])
        .maybeSingle();
      if (!wd) return NextResponse.json({ ok: false, message: "Withdrawal not found." }, { status: 404 });

      await db
        .from("withdrawal_requests")
        .update({
          status: "processed",
          processed_by: admin.user_id,
          processed_at: new Date().toISOString(),
          admin_remarks: `Payout sent successfully (Ref: ${payoutRef})`,
        })
        .eq("id", id);

      await db.from("admin_audit_logs").insert({
        actor_id: admin.user_id,
        action: "withdrawal_processed_paid",
        target_table: "withdrawal_requests",
        target_id: id,
        metadata: { user_id: wd.user_id, amount: wd.amount, net_amount: wd.net_amount, payout_ref: payoutRef },
      });

      await db.from("notifications").insert({
        user_id: wd.user_id,
        title: "✓ Withdrawal Processed!",
        message: `Your payout of ${formatMoney(wd.net_amount)} has been transferred to your account (Ref: ${payoutRef}).`,
        type: "success",
        link_url: "/withdraw",
      });
      return NextResponse.json({ ok: true, message: `Withdrawal of ${formatMoney(wd.amount)} marked as processed!` });
    }

    if (action === "reject") {
      const reason = String(body.reason ?? "Invalid bank IFSC or account number").slice(0, 250);
      const supabase = await createServerSupabase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("admin_reject_withdrawal_request", {
        p_withdrawal_id: id,
        p_reason: reason,
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      return NextResponse.json(data ?? { ok: false, message: "Rejection failed." });
    }

    return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
