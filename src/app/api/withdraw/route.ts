import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

const schema = z.object({
  amount: z.coerce.number().positive(),
  payout_type: z.enum(["bank", "upi"]),
  holder_name: z.string().trim().max(100).optional().default(""),
  bank_name: z.string().trim().max(100).optional().default(""),
  account_number: z.string().trim().max(50).optional().default(""),
  ifsc_code: z.string().trim().max(30).optional().default(""),
  upi_id: z.string().trim().max(100).optional().default(""),
});

function maskAccountRef(acct: string): string {
  const clean = acct.replace(/\s+/g, "");
  if (clean.length <= 4) return `****${clean}`;
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`;
}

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
        { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid withdrawal details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let destinationRef = "";
    if (d.payout_type === "upi") {
      if (!d.upi_id || !d.upi_id.includes("@")) {
        return NextResponse.json(
          { ok: false, message: "Please enter a valid UPI ID (e.g. name@paytm)." },
          { status: 400 }
        );
      }
      destinationRef = `UPI: ${d.upi_id}`;
    } else {
      if (!d.account_number || !d.ifsc_code || !d.holder_name) {
        return NextResponse.json(
          { ok: false, message: "Please provide complete bank account details or save them in Bank Setup." },
          { status: 400 }
        );
      }
      destinationRef = `${d.bank_name || "Bank"} ${maskAccountRef(d.account_number)} | ${d.ifsc_code.toUpperCase()} | ${d.holder_name}`;
    }

    const db = createServiceSupabaseRaw();
    const { data, error } = await db.rpc("submit_withdrawal_request", {
      p_user_id: user.id,
      p_amount: d.amount,
      p_payout_method: d.payout_type,
      p_payout_destination_ref: destinationRef,
    });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          message: `Withdrawal RPC unavailable: ${error.message}. Apply migration 20261228000700 to enable.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? { ok: false, message: "Withdrawal failed." });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Withdrawal failed." },
      { status: 500 }
    );
  }
}
