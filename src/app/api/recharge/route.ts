import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, getSettingsMap } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";
import { formatMoney, generateOrderNumber } from "@/lib/format";

const schema = z.object({
  amount: z.coerce.number().positive(),
  utr_number: z.string().trim().min(8, "Please enter a valid 12-digit UPI UTR / Transaction Reference number.").max(60),
  order_number: z.string().trim().max(50).optional().default(""),
  linked_item: z.string().trim().optional().default(""),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid payment details." },
        { status: 400 }
      );
    }

    const settings = await getSettingsMap();
    const minRecharge = Number(settings.min_recharge ?? 250);
    const { amount, linked_item } = parsed.data;
    const paymentRef = parsed.data.utr_number.replace(/\s+/g, "");
    const orderNum = parsed.data.order_number || generateOrderNumber("RCH");

    if (amount < minRecharge) {
      return NextResponse.json(
        { ok: false, message: `Minimum recharge amount is ${formatMoney(minRecharge)}.` },
        { status: 400 }
      );
    }

    const db = createServiceSupabase();
    const { data: dup } = await db
      .from("payments")
      .select("id")
      .eq("payment_reference", paymentRef)
      .maybeSingle();

    if (dup) {
      return NextResponse.json(
        {
          ok: false,
          message: "This UTR / Reference number has already been submitted. Check your payment history.",
        },
        { status: 409 }
      );
    }

    const hasLinked = linked_item.length > 0 && linked_item !== "0";
    const { data: order, error: ordErr } = await db
      .from("orders")
      .insert({
        order_number: orderNum,
        user_id: user.id,
        order_type: hasLinked ? "subscription" : "recharge",
        product_id: hasLinked ? linked_item : null,
        amount,
        payment_method: "UPI_QR",
        status: "pending",
      })
      .select("id")
      .single();

    if (ordErr || !order) {
      return NextResponse.json({ ok: false, message: ordErr?.message ?? "Failed to create order." }, { status: 500 });
    }

    const payNum = `PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10000 + Math.random() * 90000)}`;
    const { error: payErr } = await db.from("payments").insert({
      payment_number: payNum,
      order_id: order.id,
      user_id: user.id,
      amount,
      payment_method: "UPI_QR",
      payment_reference: paymentRef,
      verification_status: "pending",
    });

    if (payErr) {
      return NextResponse.json({ ok: false, message: payErr.message }, { status: 500 });
    }

    await db.from("notifications").insert({
      user_id: user.id,
      title: "⏳ Payment Pending Verification",
      message: `Your payment of ${formatMoney(amount)} (UTR: ${paymentRef}) has been submitted for admin approval.`,
      type: "info",
      link_url: "/payment-history",
    });

    return NextResponse.json({ ok: true, order_number: orderNum, payment_number: payNum });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Submission error." },
      { status: 500 }
    );
  }
}
