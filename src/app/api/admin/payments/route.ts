import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "");
    const id = String(body.id ?? "");
    // Use authenticated admin Supabase client so auth.uid() matches the admin for RBAC inside RPC
    const supabase = await createServerSupabase();

    if (action === "approve") {
      const { data, error } = await supabase.rpc("approve_manual_payment", {
        p_payment_id: id,
        p_admin_remarks: "Approved by Admin",
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: "Payment approved successfully!", data });
    }

    if (action === "reject") {
      const remark = String(body.remark ?? "Transaction reference could not be verified in bank statement").slice(0, 250);
      const { data, error } = await supabase.rpc("reject_manual_payment", {
        p_payment_id: id,
        p_admin_remarks: remark,
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: "Payment marked as rejected.", data });
    }

    return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
