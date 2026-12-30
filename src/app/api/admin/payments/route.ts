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
      const remark = String(body.remark ?? "Verified receipt of funds and approved by Admin").slice(0, 250);
      const { data, error } = await supabase.rpc("approve_manual_payment", {
        p_payment_id: id,
        p_admin_remarks: remark,
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 409 });
      return NextResponse.json({ ok: true, message: "Payment approved and wallet credited once!", data });
    }

    if (action === "reject") {
      const remark = String(body.remark ?? "").trim().slice(0, 250);
      if (remark.length < 3) {
        return NextResponse.json({ ok: false, message: "Please provide a rejection reason (min 3 characters)." }, { status: 400 });
      }
      const { data, error } = await supabase.rpc("reject_manual_payment", {
        p_payment_id: id,
        p_admin_remarks: remark,
      });
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 409 });
      return NextResponse.json({ ok: true, message: "Payment marked as rejected.", data });
    }

    return NextResponse.json({ ok: false, message: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
