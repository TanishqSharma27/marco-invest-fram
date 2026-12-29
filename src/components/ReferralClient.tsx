"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { QrCode } from "@/components/QrCode";
import { copyToClipboard } from "@/components/Toast";
import { formatMoney } from "@/lib/format";

export function ReferralClient({
  myCode,
  refLink,
  l1Pct,
  l2Pct,
  l3Pct,
  directInvites,
  totalEarnings,
}: {
  myCode: string;
  refLink: string;
  l1Pct: string;
  l2Pct: string;
  l3Pct: string;
  directInvites: number;
  totalEarnings: number;
}) {
  function nativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: "Marco AI Tools",
          text: "Join Marco AI Tools and explore AI modules with daily rewards!",
          url: refLink,
        })
        .catch(() => {});
    } else {
      copyToClipboard(refLink, "Referral link copied!");
    }
  }

  return (
    <>
      <div className="hero">
        <div className="top">
          <Link href="/" className="top__back" aria-label="Back">
            <Icon name="chevron-left" size={22} />
          </Link>
          <span className="top__title">Invite &amp; Earn</span>
          <Link href="/team" className="top__share" aria-label="My Team">
            <Icon name="users" size={19} />
          </Link>
        </div>
        <div className="hero__body">
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.84)", fontWeight: 600 }}>
            3-Tier Affiliate Partner Program
          </div>
          <div className="hero__v" style={{ fontSize: 30 }}>
            Earn {l1Pct}% + {l2Pct}% + {l3Pct}%
          </div>
        </div>
      </div>

      <div className="sum-card-3">
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="user-plus" size={17} />
          </div>
          <div className="sum-v">{directInvites}</div>
          <div className="sum-k">Direct Invites</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="award" size={17} />
          </div>
          <div className="sum-v">{l1Pct}%</div>
          <div className="sum-k">Level 1 Bonus</div>
        </div>
        <div className="sum-cell">
          <div className="sum-ic">
            <Icon name="dollar-sign" size={17} />
          </div>
          <div className="sum-v">{formatMoney(totalEarnings)}</div>
          <div className="sum-k">Total Earned</div>
        </div>
      </div>

      <div className="content" style={{ paddingBottom: 36 }}>
        <div className="ai-card" style={{ textAlign: "center", borderColor: "var(--border-glow)" }}>
          <h2 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 17, fontWeight: 800, marginBottom: 4 }}>
            Your Partner QR &amp; Link
          </h2>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 10 }}>
            Friends receive 500 free AI Credits on signup. Commissions credit instantly when they subscribe to an AI plan.
          </p>

          <div className="qr-container">
            <QrCode value={refLink} size={155} />
          </div>

          <div
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: 14,
              padding: "11px 14px",
              marginBottom: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              textAlign: "left",
            }}
          >
            <div>
              <span style={{ fontSize: 10, color: "var(--text-muted)", display: "block", textTransform: "uppercase", fontWeight: 700 }}>
                Invitation Code
              </span>
              <span style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 18, fontWeight: 800, color: "var(--primary)", letterSpacing: 1 }}>
                {myCode}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(myCode, "Referral code copied!")}
              className="btn-copy"
            >
              Copy Code
            </button>
          </div>

          <div
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              borderRadius: 14,
              padding: "11px 14px",
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              textAlign: "left",
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <span style={{ fontSize: 10, color: "var(--text-muted)", display: "block", textTransform: "uppercase", fontWeight: 700 }}>
                Referral Link
              </span>
              <span style={{ fontSize: 12, color: "#fff", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", display: "block" }}>
                {refLink}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(refLink, "Referral link copied!")}
              className="btn-copy"
            >
              Copy Link
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Join Marco AI Tools & activate GPT-4o / Claude 3.5 daily AI plans! Register: ${refLink}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-block"
              style={{ padding: "11px 6px", fontSize: 12, background: "#25D366", color: "#04150B", boxShadow: "none" }}
            >
              WhatsApp
            </a>
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(refLink)}&text=${encodeURIComponent("Join Marco AI Tools - Your AI. Your Tools. Your Growth.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-block"
              style={{ padding: "11px 6px", fontSize: 12, background: "#FFFFFF", color: "#061D0F", boxShadow: "none" }}
            >
              Telegram
            </a>
            <button
              type="button"
              onClick={nativeShare}
              className="btn-primary-block"
              style={{ padding: "11px 6px", fontSize: 12 }}
            >
              Share More
            </button>
          </div>
        </div>

        <div className="ai-card">
          <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
            Commission Structure
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, textAlign: "center" }}>
            <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: 14, padding: "12px 6px" }}>
              <div style={{ fontSize: 10, color: "var(--primary)", fontWeight: 800 }}>LEVEL 1</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", margin: "4px 0" }}>{l1Pct}%</div>
              <div style={{ fontSize: 10.5, color: "var(--text-muted)" }}>Direct Invite</div>
            </div>
            <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: 14, padding: "12px 6px" }}>
              <div style={{ fontSize: 10, color: "var(--primary)", fontWeight: 800 }}>LEVEL 2</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", margin: "4px 0" }}>{l2Pct}%</div>
              <div style={{ fontSize: 10.5, color: "var(--text-muted)" }}>Tier-2 Network</div>
            </div>
            <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: 14, padding: "12px 6px" }}>
              <div style={{ fontSize: 10, color: "#FFFFFF", fontWeight: 800 }}>LEVEL 3</div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", margin: "4px 0" }}>{l3Pct}%</div>
              <div style={{ fontSize: 10.5, color: "var(--text-muted)" }}>Tier-3 Network</div>
            </div>
          </div>
        </div>

        <div className="ai-card" style={{ background: "var(--bg-secondary)" }}>
          <h4 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
            How Referral Rewards Work
          </h4>
          <ol style={{ paddingLeft: 18, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.7 }}>
            <li>Copy your referral link or share directly via WhatsApp / Telegram.</li>
            <li>When a friend registers with your code and purchases any AI plan, you earn {l1Pct}% immediately.</li>
            <li>All referral rewards go directly into your withdrawable wallet balance.</li>
          </ol>
        </div>
      </div>
    </>
  );
}
