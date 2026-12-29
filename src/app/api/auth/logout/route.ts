import { NextResponse } from "next/server";
import { createServerSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  if (isServerSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      await supabase.auth.signOut();
    } catch {
      // Ignore
    }
  }
  return NextResponse.json({ ok: true });
}
