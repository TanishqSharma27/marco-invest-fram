import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

const schema = z.object({
  product_id: z.string().uuid("Invalid product ID."),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, code: "auth", message: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, code: "invalid", message: "Invalid product ID." }, { status: 400 });
    }

    const db = createServiceSupabaseRaw();
    const { data, error } = await db.rpc("purchase_ai_product", {
      p_user_id: user.id,
      p_product_id: parsed.data.product_id,
    });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          code: "error",
          message: `Purchase RPC unavailable: ${error.message}. Apply migration 20261228000700 to enable wallet purchases.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? { ok: false, message: "Purchase failed." });
  } catch (err) {
    return NextResponse.json(
      { ok: false, code: "error", message: err instanceof Error ? err.message : "Purchase failed." },
      { status: 500 }
    );
  }
}
