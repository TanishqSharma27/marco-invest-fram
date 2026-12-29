import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CopyInlineButton } from "@/components/CopyInlineButton";
import { Icon } from "@/components/Icon";
import { getSettingsMap, requireUser } from "@/lib/auth";
import { formatDateOnly, formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase, createServiceSupabaseRaw } from "@/lib/supabase/server";
import type { ReferralCommissionRow } from "@/lib/types";

export const dynamic = "force-dynamic";

type TeamMember = {
  id: string;
  username: string;
  referral_code: string;
  created_at: string;
  active_tools: number;
};

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  const user = await requireUser("/team");
  const sp = await searchParams;
  const activeTab = sp.level === "2" ? 2 : sp.level === "3" ? 3 : 1;
  const settings = await getSettingsMap();
  const db = createServiceSupabase();

  const l1Pct = Number(settings.referral_l1_pct ?? 10);
  const l2Pct = Number(settings.referral_l2_pct ?? 3);
  const l3Pct = Number(settings.referral_l3_pct ?? 1);

  const fetchMembers = async (parentIds: string[]): Promise<TeamMember[]> => {
    if (parentIds.length === 0) return [];
    const { data: rows } = await db
      .from("profiles")
      .select("id, username, referral_code, created_at")
      .in("referred_by", parentIds)
      .order("created_at", { ascending: false });
    if (!rows || rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    const { data: subs } = await db
      .from("subscriptions")
      .select("user_id")
      .in("user_id", ids)
      .eq("status", "active");
    const countMap: Record<string, number> = {};
    for (const s of subs ?? []) {
      countMap[s.user_id] = (countMap[s.user_id] ?? 0) + 1;
    }
    return rows.map((r) => ({ ...r, active_tools: countMap[r.id] ?? 0 }));
  };

  const l1 = await fetchMembers([user.id]);
  const l2 = await fetchMembers(l1.map((m) => m.id));
  const l3 = await fetchMembers(l2.map((m) => m.id));
  const teamIds = [...l1, ...l2, ...l3].map((m) => m.id);

  let teamRecharge = 0;
  let teamWithdraw = 0;
  if (teamIds.length > 0) {
    const [{ data: pays }, { data: wds }] = await Promise.all([
      db
        .from("payments")
        .select("amount")
        .in("user_id", teamIds)
        .eq("verification_status", "approved"),
      db
        .from("withdrawal_requests")
        .select("amount")
        .in("user_id", teamIds)
        .in("status", ["approved", "processed"]),
    ]);
    teamRecharge = (pays ?? []).reduce((s, r) => s + Number(r.amount), 0);
    teamWithdraw = (wds ?? []).reduce((s, r) => s + Number(r.amount), 0);
  }

  let commissions: ReferralCommissionRow[] = [];
  const lvlTotals: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  try {
    const { data: commData } = await createServiceSupabaseRaw()
      .from("referral_commissions")
      .select("*, referee:profiles!referral_commissions_referee_id_fkey(username), orders(order_number)")
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);
    commissions = (commData ?? []).map((c: Record<string, unknown>) => {
      const lvl = Number(c.level ?? 1);
      lvlTotals[lvl] = (lvlTotals[lvl] ?? 0) + Number(c.commission_amount ?? 0);
      return {
        id: String(c.id),
        referrer_id: String(c.referrer_id),
        referee_id: String(c.referee_id),
        order_id: String(c.order_id),
        level: lvl,
        purchase_amount: Number(c.purchase_amount ?? 0),
        commission_rate: Number(c.commission_rate ?? 0),
        commission_amount: Number(c.commission_amount ?? 0),
        status: String(c.status),
        created_at: String(c.created_at),
        referee_name: (c.referee as { username?: string } | null)?.username ?? "Member",
        order_number: (c.orders as { order_number?: string } | null)?.order_number ?? "",
      };
    });
  } catch {
    commissions = [];
  }

  const totalMembers = l1.length + l2.length + l3.length;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const myRefLink = `${appUrl.replace(/\/$/, "")}/register?ref=${encodeURIComponent(user.referral_code)}`;
  const currentList = activeTab === 1 ? l1 : activeTab === 2 ? l2 : l3;

  const tiers = [
    { label: "Level 1 (Direct)", pct: l1Pct, count: l1.length, earned: lvlTotals[1], color: "#2BFB76" },
    { label: "Level 2 (Indirect)", pct: l2Pct, count: l2.length, earned: lvlTotals[2], color: "#8DFCA8" },
    { label: "Level 3 (Network)", pct: l3Pct, count: l3.length, earned: lvlTotals[3], color: "#FFFFFF" },
  ];

  return (
    <AppShell hideHeader isLoggedIn>
      <div className="hero">
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">My Network Team</span>
          <Link href="/referral" className="top__share" aria-label="Share">
            <Icon name="share-2" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Total Referral Rewards Earned
          </div>
          <div className="hero__v">{formatMoney(user.total_earnings)}</div>
        </div>
      </div>

      <div className="sum-card-3">
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="users" size={17} />
          </div>
          <div className="sum-v">{totalMembers}</div>
          <div className="sum-k">Team Members</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="arrow-down-circle" size={17} />
          </div>
          <div className="sum-v">{formatMoney(teamRecharge)}</div>
          <div className="sum-k">Team Recharge</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="arrow-up-circle" size={17} />
          </div>
          <div className="sum-v">{formatMoney(teamWithdraw)}</div>
          <div className="sum-k">Team Withdraw</div>
        </div>
      </div>

      <div className="content" style={{ paddingBottom: 36 }}>
        <div
          className="ai-card"
          style={{
            background: "var(--hero-gradient)",
            borderColor: "rgba(43,251,118,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 800, color: "#fff" }}>
              Invite &amp; Earn Up To {l1Pct}%
            </div>
            <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.86)", marginTop: 2 }}>
              Code: <strong style={{ color: "var(--primary)" }}>{user.referral_code}</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <CopyInlineButton text={myRefLink} label="Copy" message="Invite link copied!" />
            <Link href="/referral" className="btn-buy" style={{ padding: "7px 14px", fontSize: 12 }}>
              Share
            </Link>
          </div>
        </div>

        <div className="ai-card">
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 14.5, fontWeight: 700, marginBottom: 12 }}>
            Commission Tiers
          </h3>
          {tiers.map((ld) => {
            const barW = totalMembers > 0 ? Math.round((ld.count / totalMembers) * 100) : 0;
            return (
              <div key={ld.label} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, color: "#fff" }}>
                    {ld.label} <span style={{ color: ld.color }}>({ld.pct}%)</span>
                  </span>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {ld.count} Members • <strong style={{ color: "var(--success)" }}>{formatMoney(ld.earned)}</strong>
                  </span>
                </div>
                <div style={{ height: 6, background: "var(--bg-secondary)", borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.max(4, barW)}%`, background: ld.color, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="product-tabs" style={{ marginTop: 14 }}>
          <Link href="/team?level=1" className={`product-tab ${activeTab === 1 ? "is-active" : ""}`} style={{ fontSize: 12 }}>
            LV1 ({l1.length})
          </Link>
          <Link href="/team?level=2" className={`product-tab ${activeTab === 2 ? "is-active" : ""}`} style={{ fontSize: 12 }}>
            LV2 ({l2.length})
          </Link>
          <Link href="/team?level=3" className={`product-tab ${activeTab === 3 ? "is-active" : ""}`} style={{ fontSize: 12 }}>
            LV3 ({l3.length})
          </Link>
        </div>

        {currentList.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "28px 18px" }}>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
              No members in Level {activeTab} yet.
            </p>
            <Link href="/referral" className="btn-buy">
              Invite Friends Now
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
            {currentList.map((m) => (
              <div
                className="ai-card"
                key={m.id}
                style={{ marginTop: 0, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#fff" }}>
                    {m.username}{" "}
                    <span className="p-model-pill" style={{ marginLeft: 5 }}>
                      {m.referral_code}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>
                    Joined {formatDateOnly(m.created_at)}
                  </div>
                </div>
                <span className={`status-pill ${m.active_tools > 0 ? "status-active" : "status-pending"}`}>
                  {m.active_tools} Active
                </span>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="dollar-sign" size={16} style={{ color: "var(--success)" }} /> Commission History
          </h3>
          {commissions.length === 0 ? (
            <div className="ai-card" style={{ marginTop: 0, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
              No referral commissions credited yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {commissions.map((comm) => (
                <div
                  className="ai-card"
                  key={comm.id}
                  style={{ marginTop: 0, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: "#fff" }}>
                      {comm.referee_name}{" "}
                      <span style={{ color: "var(--primary)", fontSize: 11 }}>
                        (LV{comm.level} • {Number(comm.commission_rate)}%)
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                      Plan: {formatMoney(comm.purchase_amount)} • {formatDateTime(comm.created_at)}
                    </div>
                  </div>
                  <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 800, color: "var(--success)" }}>
                    +{formatMoney(comm.commission_amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
