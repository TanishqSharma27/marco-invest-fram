import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";

function parseFiniteNonNegative(
  raw: unknown,
  label: string,
  fallback?: number
): { ok: true; value: number } | { ok: false; message: string } {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    if (fallback !== undefined) return { ok: true, value: fallback };
    return { ok: false, message: `${label} is required.` };
  }
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, message: `${label} must be a valid non-negative number.` };
  }
  return { ok: true, value: num };
}

function parsePositiveInt(
  raw: unknown,
  label: string,
  fallback: number
): { ok: true; value: number } | { ok: false; message: string } {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    return { ok: true, value: fallback };
  }
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || num < 1) {
    return { ok: false, message: `${label} must be at least 1.` };
  }
  return { ok: true, value: Math.floor(num) };
}

function parseOptionalPrice(
  raw: unknown
): { ok: true; value: number | null } | { ok: false; message: string } {
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    return { ok: true, value: null };
  }
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, message: "Original price must be a valid non-negative number." };
  }
  return { ok: true, value: num === 0 ? null : num };
}

function parseBoolean(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw === 1;
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
  }
  return false;
}

function parseNullableString(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validateImageUrl(
  raw: unknown
): { ok: true; value: string | null; wasProvided: boolean } | { ok: false; message: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null, wasProvided: false };
  }
  const trimmed = String(raw).trim();
  if (!trimmed) {
    return { ok: true, value: null, wasProvided: false };
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { ok: true, value: trimmed, wasProvided: true };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return { ok: true, value: parsed.toString(), wasProvided: true };
    }
    return { ok: false, message: "Image URL must use http://, https://, or a relative / path." };
  } catch {
    return { ok: false, message: "Image URL must be a valid http:// or https:// URL." };
  }
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.must_change_password) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "save");
    const db = createServiceSupabase();
    const dbRaw = createServiceSupabaseRaw();

    if (action === "delete") {
      const targetId = String(body.id ?? "").trim();
      if (!targetId) {
        return NextResponse.json({ ok: false, message: "Product ID is required." }, { status: 400 });
      }
      const { error } = await db.from("ai_products").delete().eq("id", targetId);
      if (error) {
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      }
      await db.from("admin_audit_logs").insert({
        actor_id: admin.user_id,
        action: "product_deleted",
        target_table: "ai_products",
        target_id: targetId,
        metadata: {},
      });
      return NextResponse.json({ ok: true, message: "AI Product removed successfully." });
    }

    if (action === "toggle") {
      const targetId = String(body.id ?? "").trim();
      if (!targetId) {
        return NextResponse.json({ ok: false, message: "Product ID is required." }, { status: 400 });
      }
      const { data: curr, error: currError } = await db
        .from("ai_products")
        .select("status")
        .eq("id", targetId)
        .single();
      if (currError || !curr) {
        return NextResponse.json(
          { ok: false, message: currError?.message || "Product not found." },
          { status: currError ? 500 : 404 }
        );
      }
      const next = curr.status === "active" ? "inactive" : "active";
      const { error: updateError } = await db
        .from("ai_products")
        .update({ status: next, updated_at: new Date().toISOString() })
        .eq("id", targetId);
      if (updateError) {
        return NextResponse.json({ ok: false, message: updateError.message }, { status: 500 });
      }
      await db.from("admin_audit_logs").insert({
        actor_id: admin.user_id,
        action: "product_status_toggled",
        target_table: "ai_products",
        target_id: targetId,
        metadata: { previous_status: curr.status, new_status: next },
      });
      return NextResponse.json({ ok: true, message: `Product set to ${next}.` });
    }

    const editId = String(body.id ?? "").trim();
    const name = String(body.name ?? "").trim();
    const categoryId = String(body.category_id ?? "").trim();

    if (!name) {
      return NextResponse.json({ ok: false, message: "Product name is mandatory." }, { status: 400 });
    }
    if (!categoryId) {
      return NextResponse.json({ ok: false, message: "Category is mandatory." }, { status: 400 });
    }

    const priceRes = parseFiniteNonNegative(body.subscription_price, "Subscription price");
    if (!priceRes.ok || priceRes.value <= 0) {
      return NextResponse.json(
        { ok: false, message: priceRes.ok ? "Subscription price must be greater than zero." : priceRes.message },
        { status: 400 }
      );
    }

    const durationRes = parsePositiveInt(body.duration_days, "Duration days", 30);
    if (!durationRes.ok) {
      return NextResponse.json({ ok: false, message: durationRes.message }, { status: 400 });
    }

    const dailyRes = parseFiniteNonNegative(body.daily_income, "Daily income", 0);
    if (!dailyRes.ok) {
      return NextResponse.json({ ok: false, message: dailyRes.message }, { status: 400 });
    }

    const hasExplicitTotal =
      body.total_income !== undefined &&
      body.total_income !== null &&
      !(typeof body.total_income === "string" && body.total_income.trim() === "");
    const totalRes = hasExplicitTotal
      ? parseFiniteNonNegative(body.total_income, "Total income")
      : { ok: true as const, value: dailyRes.value * durationRes.value };
    if (!totalRes.ok) {
      return NextResponse.json({ ok: false, message: totalRes.message }, { status: 400 });
    }

    const origRes = parseOptionalPrice(body.original_price);
    if (!origRes.ok) {
      return NextResponse.json({ ok: false, message: origRes.message }, { status: 400 });
    }

    const limitRes = parsePositiveInt(body.purchase_limit, "Purchase limit", 10);
    if (!limitRes.ok) {
      return NextResponse.json({ ok: false, message: limitRes.message }, { status: 400 });
    }

    const creditsRes = parseFiniteNonNegative(body.ai_credits_bonus, "Bonus AI credits", 0);
    if (!creditsRes.ok) {
      return NextResponse.json({ ok: false, message: creditsRes.message }, { status: 400 });
    }

    const imgRes = validateImageUrl(body.image_url);
    if (!imgRes.ok) {
      return NextResponse.json({ ok: false, message: imgRes.message }, { status: 400 });
    }

    const planTierRaw = String(body.plan_tier ?? "normal").trim().toLowerCase();
    if (planTierRaw !== "normal" && planTierRaw !== "vip") {
      return NextResponse.json({ ok: false, message: "Plan tier must be 'normal' or 'vip'." }, { status: 400 });
    }

    let resolvedImageUrl: string | null = imgRes.value;
    if (editId && !imgRes.wasProvided && !parseBoolean(body.clear_image_url)) {
      const { data: existingRow, error: existingError } = await dbRaw
        .from("ai_products")
        .select("image_url")
        .eq("id", editId)
        .single();
      if (existingError) {
        return NextResponse.json({ ok: false, message: existingError.message }, { status: 500 });
      }
      resolvedImageUrl = existingRow?.image_url ?? null;
    }

    const features = Array.isArray(body.features)
      ? body.features.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(body.features ?? "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);

    const aiModel = String(body.ai_model ?? "").trim() || "GPT-4o Omni";
    const icon = String(body.icon ?? "").trim() || "cpu";
    const badgeText = parseNullableString(body.badge_text);
    const shortDescRaw = body.short_description ?? body.short_desc ?? "";
    const shortDescription = String(shortDescRaw).trim() || name;
    const description = String(body.description ?? "").trim() || name;
    const usageLimits = String(body.usage_limits ?? "").trim() || "Unlimited Queries";

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const basePayload = {
      name,
      ai_model: aiModel,
      plan_tier: planTierRaw,
      category_id: categoryId,
      subscription_price: priceRes.value,
      original_price: origRes.value,
      daily_income: dailyRes.value,
      total_income: totalRes.value,
      duration_days: durationRes.value,
      purchase_limit: limitRes.value,
      usage_limits: usageLimits,
      ai_credits_bonus: Math.floor(creditsRes.value),
      icon,
      badge_text: badgeText,
      image_url: resolvedImageUrl,
      short_description: shortDescription,
      description,
      features,
      is_offer_plan: parseBoolean(body.is_offer_plan),
      is_featured: parseBoolean(body.is_featured),
      is_popular: parseBoolean(body.is_popular),
      updated_at: new Date().toISOString(),
    };

    if (editId) {
      const { data: updated, error } = await dbRaw
        .from("ai_products")
        .update(basePayload)
        .eq("id", editId)
        .select("*")
        .single();
      if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      await db.from("admin_audit_logs").insert({
        actor_id: admin.user_id,
        action: "product_updated",
        target_table: "ai_products",
        target_id: editId,
        metadata: { name, subscription_price: priceRes.value, daily_income: dailyRes.value, total_income: totalRes.value, image_url: resolvedImageUrl },
      });
      return NextResponse.json({
        ok: true,
        message: `AI Module '${name}' updated successfully!`,
        product: updated,
      });
    }

    const code = `AI-${(slug || "MODEL").slice(0, 5).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;
    const { data: created, error } = await dbRaw
      .from("ai_products")
      .insert({
        ...basePayload,
        slug: `${slug || "model"}-${Math.floor(100 + Math.random() * 900)}`,
        product_code: code,
        status: "active",
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
    await db.from("admin_audit_logs").insert({
      actor_id: admin.user_id,
      action: "product_created",
      target_table: "ai_products",
      target_id: String((created as { id?: string } | null)?.id ?? ""),
      metadata: { name, subscription_price: priceRes.value, daily_income: dailyRes.value, total_income: totalRes.value, image_url: resolvedImageUrl },
    });
    return NextResponse.json({
      ok: true,
      message: `New AI Module '${name}' created successfully!`,
      product: created,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, message: err instanceof Error ? err.message : "Error." }, { status: 500 });
  }
}
