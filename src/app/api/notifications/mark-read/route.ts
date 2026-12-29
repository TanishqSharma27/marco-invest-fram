import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/server";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Please sign in first." }, { status: 401 });
  }

  try {
    const db = createServiceSupabase();
    const { data: notifs } = await db
      .from("notifications")
      .select("id")
      .or(`user_id.eq.${user.id},user_id.is.null`);

    if (notifs && notifs.length > 0) {
      const rows = notifs.map((n) => ({
        notification_id: n.id,
        user_id: user.id,
        read_at: new Date().toISOString(),
      }));
      await db
        .from("notification_reads")
        .upsert(rows, { onConflict: "notification_id,user_id" });
    }
    return NextResponse.json({ ok: true, message: "All notifications marked as read." });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Failed." },
      { status: 500 }
    );
  }
}
