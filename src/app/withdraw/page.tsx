import { AppShell } from "@/components/AppShell";
import { WithdrawClient } from "@/components/WithdrawClient";
import { getSettingsMap, requireUser } from "@/lib/auth";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";
import type { BankDetailsRow, WithdrawalRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function WithdrawPage() {
  const user = await requireUser("/withdraw");
  const settings = await getSettingsMap();
  const db = createServiceSupabase();

  let bank: BankDetailsRow | null = null;
  try {
    const { data: bankData } = await createServiceSupabaseRaw()
      .from("user_payout_accounts")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (bankData) {
      bank = {
        id: String(bankData.id),
        user_id: String(bankData.user_id),
        holder_name: String(bankData.holder_name),
        bank_name: String(bankData.bank_name),
        account_number: String(bankData.account_mask),
        account_last4: String(bankData.account_last4),
        ifsc_code: String(bankData.ifsc_code),
        upi_id: bankData.upi_id ? String(bankData.upi_id) : null,
        is_verified: Boolean(bankData.is_verified),
      };
    }
  } catch {
    bank = null;
  }

  const { data: wdData } = await db
    .from("withdrawal_requests")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <AppShell hideHeader isLoggedIn>
      <WithdrawClient
        username={user.username}
        balance={Number(user.balance)}
        totalWithdrawn={Number(user.total_withdrawn)}
        minWithdrawal={Number(settings.min_withdrawal ?? 120)}
        feePct={Number(settings.withdrawal_fee_pct ?? 10)}
        bank={bank}
        withdrawals={(wdData ?? []) as WithdrawalRow[]}
      />
    </AppShell>
  );
}
