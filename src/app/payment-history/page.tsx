import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/format";
import { createServiceSupabase } from "@/lib/supabase/server";
import type { PaymentRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PaymentHistoryPage() {
  const user = await requireUser("/payment-history");
  const db = createServiceSupabase();

  const { data } = await db
    .from("payments")
    .select("*, orders(order_number, order_type, status)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const payments: PaymentRow[] = (data ?? []).map((p: Record<string, unknown>) => {
    const ord = (p.orders ?? {}) as Record<string, unknown>;
    return {
      id: String(p.id),
      payment_number: String(p.payment_number),
      order_id: String(p.order_id),
      user_id: String(p.user_id),
      amount: Number(p.amount ?? 0),
      payment_method: String(p.payment_method ?? "UPI_QR"),
      utr_number: String(p.payment_reference ?? ""),
      receipt_image: (p.receipt_storage_path as string | null) ?? null,
      verification_status: String(p.verification_status),
      admin_note: (p.admin_remarks as string | null) ?? null,
      verified_by: (p.verified_by as string | null) ?? null,
      verified_at: (p.verified_at as string | null) ?? null,
      created_at: String(p.created_at),
      order_number: String(ord.order_number ?? ""),
      item_type: String(ord.order_type ?? ""),
      order_status: String(ord.status ?? ""),
    };
  });

  return (
    <AppShell hideHeader isLoggedIn>
      <div className="hero" style={{ paddingBottom: 28 }}>
        <div className="top">
          <Link href="/profile" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Payment History</span>
          <Link href="/recharge" className="top__share" aria-label="Recharge">
            <Icon name="plus-circle" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            Current Wallet Balance
          </div>
          <div className="hero__v" style={{ fontSize: 32 }}>
            {formatMoney(user.balance)}
          </div>
        </div>
      </div>

      <div className="content" style={{ paddingTop: 14, paddingBottom: 36 }}>
        {payments.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "38px 20px" }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: "50%",
                background: "rgba(43,251,118,0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
                color: "var(--primary)",
              }}
            >
              <Icon name="file-text" size={26} />
            </div>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
              No Payment Records Yet
            </h3>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 16 }}>
              You haven&apos;t submitted any UPI recharge transactions yet.
            </p>
            <Link href="/recharge" className="btn-buy">
              Recharge via UPI QR
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {payments.map((pay) => {
              const pill =
                pay.verification_status === "approved"
                  ? "status-approved"
                  : pay.verification_status === "rejected"
                  ? "status-rejected"
                  : "status-pending";
              return (
                <div className="ai-card" key={pay.id} style={{ marginTop: 0, padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                    <div>
                      <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700, letterSpacing: 0.4 }}>
                        {pay.order_number}
                      </span>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 20, fontWeight: 800, color: "#fff", marginTop: 2 }}>
                        {formatMoney(pay.amount)}
                      </div>
                    </div>
                    <span className={`status-pill ${pill}`}>● {pay.verification_status}</span>
                  </div>

                  <div
                    style={{
                      background: "var(--bg-secondary)",
                      padding: "11px 12px",
                      borderRadius: 12,
                      fontSize: 12,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                    }}
                  >
                    <div>
                      <span style={{ color: "var(--text-muted)", display: "block", fontSize: 10 }}>Submitted UTR</span>
                      <span style={{ fontFamily: "monospace", fontWeight: 700, color: "#fff" }}>{pay.utr_number}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--text-muted)", display: "block", fontSize: 10 }}>Submitted At</span>
                      <span style={{ color: "var(--text-secondary)" }}>{formatDateTime(pay.created_at)}</span>
                    </div>
                  </div>

                  {pay.admin_note && (
                    <div
                      style={{
                        marginTop: 10,
                        background: "rgba(43,251,118,0.08)",
                        borderLeft: "3px solid var(--primary)",
                        padding: "8px 12px",
                        borderRadius: 6,
                        fontSize: 11.5,
                        color: "var(--text-secondary)",
                      }}
                    >
                      <strong style={{ color: "#fff" }}>Admin Remark:</strong> {pay.admin_note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
