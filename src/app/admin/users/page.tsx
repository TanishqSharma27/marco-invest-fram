import { AdminPageFrame } from "@/components/AdminPageFrame";
import { AdminUsersClient, type AdminUserItem } from "@/components/admin/AdminUsersClient";
import { createServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const search = (sp.q ?? "").trim();
  const db = createServiceSupabase();

  const [{ data: userRows }, { data: wallets }, { data: subs }, { data: refs }, authList] = await Promise.all([
    db.from("profiles").select("*").order("created_at", { ascending: false }),
    db.from("wallet_accounts").select("user_id, available_balance, ai_credits"),
    db.from("subscriptions").select("user_id").eq("status", "active"),
    db.from("profiles").select("referred_by").not("referred_by", "is", null),
    db.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  const emailMap = new Map<string, string>();
  for (const au of authList.data?.users ?? []) {
    if (au.email) emailMap.set(au.id, au.email);
  }

  const walletMap = new Map<string, { balance: number; credits: number }>();
  for (const w of wallets ?? []) {
    walletMap.set(w.user_id, {
      balance: Number(w.available_balance),
      credits: Number(w.ai_credits),
    });
  }
  const subCounts: Record<string, number> = {};
  for (const s of subs ?? []) subCounts[s.user_id] = (subCounts[s.user_id] ?? 0) + 1;
  const refCounts: Record<string, number> = {};
  for (const r of refs ?? []) {
    if (r.referred_by) refCounts[r.referred_by] = (refCounts[r.referred_by] ?? 0) + 1;
  }

  const needle = search.toLowerCase();
  const users: AdminUserItem[] = (userRows ?? [])
    .map((u) => {
      const w = walletMap.get(u.id);
      const extra = u as unknown as { phone?: string | null };
      return {
        id: u.id,
        username: u.username,
        email: emailMap.get(u.id) ?? "",
        phone: extra.phone ?? "",
        referral_code: u.referral_code,
        balance: w?.balance ?? 0,
        ai_credits: w?.credits ?? 0,
        active_subs: subCounts[u.id] ?? 0,
        direct_refs: refCounts[u.id] ?? 0,
        status: u.status,
        created_at: u.created_at,
      };
    })
    .filter((u) => {
      if (!needle) return true;
      return (
        u.username.toLowerCase().includes(needle) ||
        u.email.toLowerCase().includes(needle) ||
        u.id.toLowerCase().includes(needle) ||
        u.phone.toLowerCase().includes(needle) ||
        u.referral_code.toLowerCase().includes(needle)
      );
    });

  return (
    <AdminPageFrame title="User Management">
      <AdminUsersClient users={users} search={search} />
    </AdminPageFrame>
  );
}
