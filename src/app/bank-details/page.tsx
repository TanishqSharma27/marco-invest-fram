import { AppShell } from "@/components/AppShell";
import { BankDetailsClient } from "@/components/BankDetailsClient";
import { requireUser } from "@/lib/auth";
import { createServiceSupabaseRaw } from "@/lib/supabase/server";
import type { BankDetailsRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BankDetailsPage() {
  const user = await requireUser("/bank-details");
  let bank: BankDetailsRow | null = null;
  try {
    const { data } = await createServiceSupabaseRaw()
      .from("user_payout_accounts")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data) {
      bank = {
        id: String(data.id),
        user_id: String(data.user_id),
        holder_name: String(data.holder_name),
        bank_name: String(data.bank_name),
        account_number: String(data.account_mask),
        account_last4: String(data.account_last4),
        ifsc_code: String(data.ifsc_code),
        upi_id: data.upi_id ? String(data.upi_id) : null,
        is_verified: Boolean(data.is_verified),
      };
    }
  } catch {
    bank = null;
  }

  return (
    <AppShell hideHeader isLoggedIn>
      <BankDetailsClient username={user.username} initialBank={bank} />
    </AppShell>
  );
}
