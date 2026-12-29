import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, msg: "Please sign in first.", chances_left: 0 }, { status: 401 });
  }

  try {
    const db = createServiceSupabaseRaw();
    const { data, error } = await db.rpc("spin_lucky_wheel", {
      p_user_id: user.id,
    });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          msg: `Lucky Spin RPC unavailable: ${error.message}. Apply migration 20261228000700 to enable.`,
          chances_left: 0,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? { ok: false, msg: "Spin unavailable.", chances_left: 0 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, msg: err instanceof Error ? err.message : "Spin error.", chances_left: 0 },
      { status: 500 }
    );
  }
}
