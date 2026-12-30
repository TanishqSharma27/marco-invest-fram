import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

const BUCKET = "deposit-proofs";
const SIGNED_URL_TTL_SECONDS = 120;

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const paymentId = String(url.searchParams.get("id") ?? "").trim();
    if (!paymentId) {
      return NextResponse.json({ ok: false, message: "Payment ID is required." }, { status: 400 });
    }

    const db = createServiceSupabase();
    const { data: payment, error } = await db
      .from("payments")
      .select("id, receipt_storage_path, user_id")
      .eq("id", paymentId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    }
    if (!payment || !payment.receipt_storage_path) {
      return NextResponse.json({ ok: false, message: "No payment screenshot found for this record." }, { status: 404 });
    }

    const storagePath = payment.receipt_storage_path.trim();
    if (storagePath.includes("..") || storagePath.startsWith("/")) {
      return NextResponse.json({ ok: false, message: "Invalid storage path." }, { status: 400 });
    }

    const { data: signed, error: signErr } = await db.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        { ok: false, message: signErr?.message || "Could not generate signed URL." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      signedUrl: signed.signedUrl,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Error." },
      { status: 500 }
    );
  }
}
