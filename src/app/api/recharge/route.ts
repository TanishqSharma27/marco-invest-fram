import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser, getSettingsMap } from "@/lib/auth";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";
import { formatMoney, generateOrderNumber } from "@/lib/format";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const BUCKET = "deposit-proofs";

function detectImageType(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  // WebP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Please sign in first." }, { status: 401 });
  }

  let uploadedPath: string | null = null;
  const db = createServiceSupabase();

  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { ok: false, message: "Please upload your payment screenshot using the deposit form." },
        { status: 400 }
      );
    }

    const form = await req.formData();
    const rawAmount = Number(form.get("amount"));
    const orderNumRaw = String(form.get("order_number") ?? "").trim().slice(0, 50);
    const linkedItem = String(form.get("linked_item") ?? "").trim();
    const optionalUtr = String(form.get("utr_number") ?? "").replace(/\s+/g, "").slice(0, 60);
    const file = form.get("screenshot");

    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json({ ok: false, message: "Please enter a valid deposit amount." }, { status: 400 });
    }

    const settings = await getSettingsMap();
    const minRecharge = Number(settings.min_recharge ?? 250);
    if (rawAmount < minRecharge) {
      return NextResponse.json(
        { ok: false, message: `Minimum recharge amount is ${formatMoney(minRecharge)}.` },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { ok: false, message: "Please upload a payment screenshot (JPEG, PNG, or WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, message: "Screenshot file is too large. Maximum allowed size is 5 MB." },
        { status: 400 }
      );
    }

    const allowedClientTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedClientTypes.has(file.type)) {
      return NextResponse.json(
        { ok: false, message: "Invalid file type. Only JPEG, PNG, and WebP images are allowed." },
        { status: 400 }
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buf);
    if (!detected) {
      return NextResponse.json(
        { ok: false, message: "Invalid image file content. Please upload a valid JPEG, PNG, or WebP screenshot." },
        { status: 400 }
      );
    }

    const orderNum = orderNumRaw || generateOrderNumber("RCH");
    const safeOrder = orderNum.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "RCH";
    const uniqueToken = `${Date.now()}-${randomBytes(6).toString("hex")}`;
    const storagePath = `${user.id}/${safeOrder}-${uniqueToken}.${detected.ext}`;

    // Verify optional UTR if supplied
    if (optionalUtr) {
      if (optionalUtr.length < 6) {
        return NextResponse.json(
          { ok: false, message: "If provided, UTR / Reference must be at least 6 characters." },
          { status: 400 }
        );
      }
      const { data: dup } = await db
        .from("payments")
        .select("id")
        .eq("payment_reference", optionalUtr)
        .in("verification_status", ["pending", "approved"])
        .maybeSingle();
      if (dup) {
        return NextResponse.json(
          { ok: false, message: "This UTR / Reference number has already been submitted." },
          { status: 409 }
        );
      }
    }

    // Upload to private bucket under owner-specific path
    const { error: uploadErr } = await db.storage
      .from(BUCKET)
      .upload(storagePath, buf, {
        contentType: detected.mime,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { ok: false, message: `Failed to upload screenshot: ${uploadErr.message}` },
        { status: 500 }
      );
    }
    uploadedPath = storagePath;

    const hasLinked = linkedItem.length > 0 && linkedItem !== "0";
    const { data: order, error: ordErr } = await db
      .from("orders")
      .insert({
        order_number: orderNum,
        user_id: user.id,
        order_type: hasLinked ? "subscription" : "recharge",
        product_id: hasLinked ? linkedItem : null,
        amount: rawAmount,
        payment_method: "UPI_QR",
        status: "pending",
      })
      .select("id")
      .single();

    if (ordErr || !order) {
      await db.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json(
        { ok: false, message: ordErr?.message ?? "Failed to create order." },
        { status: 500 }
      );
    }

    const payNum = `PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10000 + Math.random() * 90000)}`;
    const dbRaw = createServiceSupabaseRaw();
    const { error: payErr } = await dbRaw.from("payments").insert({
      payment_number: payNum,
      order_id: order.id,
      user_id: user.id,
      amount: rawAmount,
      payment_method: "UPI_QR",
      payment_reference: optionalUtr || null,
      receipt_storage_path: storagePath,
      verification_status: "pending",
    });

    if (payErr) {
      await db.from("orders").delete().eq("id", order.id);
      await db.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json({ ok: false, message: payErr.message }, { status: 500 });
    }

    await db.from("notifications").insert({
      user_id: user.id,
      title: "⏳ Payment Pending Verification",
      message: `Your deposit request of ${formatMoney(rawAmount)} with payment screenshot has been submitted for admin verification.`,
      type: "info",
      link_url: "/payment-history",
    });

    return NextResponse.json({
      ok: true,
      order_number: orderNum,
      payment_number: payNum,
      receipt_uploaded: true,
    });
  } catch (err) {
    if (uploadedPath) {
      await db.storage.from(BUCKET).remove([uploadedPath]).catch(() => {});
    }
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Submission error." },
      { status: 500 }
    );
  }
}
