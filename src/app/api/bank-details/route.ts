import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

const schema = z.object({
  holder_name: z.string().trim().min(1, "Account holder name is required.").max(100),
  bank_name: z.string().trim().min(1, "Bank name is required.").max(100),
  account_number: z.string().trim().min(4, "Account number is required.").max(50),
  ifsc_code: z.string().trim().min(4, "IFSC code is required.").max(30),
  upi_id: z.string().trim().max(100).optional().default(""),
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
        { ok: false, message: parsed.error.issues[0]?.message ?? "Please fill in all mandatory bank account fields." },
        { status: 400 }
      );
    }

    const cleanAcct = parsed.data.account_number.replace(/\s+/g, "");
    const last4 = cleanAcct.slice(-4);
    const masked = `${"*".repeat(Math.max(0, cleanAcct.length - 4))}${last4}`;
    const fingerprint = createHash("sha256").update(cleanAcct).digest("hex");

    const db = createServiceSupabaseRaw();
    const { error } = await db.from("user_payout_accounts").upsert(
      {
        user_id: user.id,
        holder_name: parsed.data.holder_name,
        bank_name: parsed.data.bank_name,
        account_last4: last4,
        account_mask: masked,
        account_fingerprint: fingerprint,
        ifsc_code: parsed.data.ifsc_code.toUpperCase(),
        upi_id: parsed.data.upi_id || null,
        is_verified: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          message: `Payout account table unavailable: ${error.message}. Apply migration 20261228000700 to enable.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, message: "Bank & UPI payout details saved securely (account masked)!" });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Failed to save details." },
      { status: 500 }
    );
  }
}
