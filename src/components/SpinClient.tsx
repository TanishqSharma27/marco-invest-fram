"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { showToast } from "@/components/Toast";
import { SPIN_SEGMENTS } from "@/lib/format";

const ANGLES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];

export function SpinClient({
  initialChances,
  activePlans,
  spunToday,
}: {
  initialChances: number;
  activePlans: number;
  spunToday: number;
}) {
  const router = useRouter();
  const [chances, setChances] = useState(initialChances);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<{ label: string; msg: string } | null>(null);

  async function doSpin() {
    if (spinning) return;
    if (chances <= 0) {
      showToast("No spins left. Activate an AI plan to unlock daily spin.", "error");
      return;
    }
    setSpinning(true);
    try {
      const resp = await fetch("/api/spin", { method: "POST" });
      const res = await resp.json();
      if (!res || !res.ok) {
        setSpinning(false);
        if (typeof res?.chances_left === "number") setChances(res.chances_left);
        showToast(res?.msg || "Spin unavailable", "error");
        return;
      }

      const seg = Math.max(0, Math.min(7, (Number(res.position) || 1) - 1));
      const SEG = 360 / 8;
      const finalMod = (360 - (seg * SEG + SEG / 2)) % 360;
      const current = ((rotation % 360) + 360) % 360;
      const nextRot = rotation + 6 * 360 + ((finalMod - current + 360) % 360);
      setRotation(nextRot);

      setTimeout(() => {
        setChances(typeof res.chances_left === "number" ? res.chances_left : 0);
        setSpinning(false);
        setResult({
          label: res.prize?.label || "—",
          msg: res.msg || "Added to wallet!",
        });
      }, 4700);
    } catch {
      setSpinning(false);
      showToast("Network error. Please try again.", "error");
    }
  }

  return (
    <>
      <section
        style={{
          position: "relative",
          padding: "8px 16px 56px",
          borderRadius: "0 0 34px 34px",
          background: "var(--hero-gradient)",
          overflow: "hidden",
        }}
      >
        <header className="top">
          <h1>Lucky Spin</h1>
        </header>

        <div style={{ position: "relative", zIndex: 2, width: "min(310px, 84vw)", aspectRatio: "1", margin: "8px auto 0" }}>
          <div style={{ position: "absolute", zIndex: 6, left: "50%", top: -8, transform: "translateX(-50%)", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.65))" }}>
            <svg viewBox="0 0 36 44" fill="none" style={{ width: 34, height: 42 }}>
              <path d="M18 43 3.5 15a16 16 0 0 1 29 0L18 43Z" fill="#060D09" />
              <path d="M18 38 6.8 15.2a12.6 12.6 0 0 1 22.4 0L18 38Z" fill="#2BFB76" />
              <circle cx="18" cy="15" r="5" fill="#FFFFFF" />
            </svg>
          </div>

          <svg viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none", filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.65))" }}>
            <defs>
              <linearGradient id="rimGreen" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#2BFB76" />
                <stop offset=".5" stopColor="#FFFFFF" />
                <stop offset="1" stopColor="#199B4C" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="46.6" fill="none" stroke="url(#rimGreen)" strokeWidth="6.8" />
            <g fill="#2BFB76">
              <circle cx="50" cy="3.4" r="1.5" /><circle cx="67.83" cy="6.95" r="1.5" />
              <circle cx="82.95" cy="17.05" r="1.5" /><circle cx="93.05" cy="32.17" r="1.5" />
              <circle cx="96.6" cy="50" r="1.5" /><circle cx="93.05" cy="67.83" r="1.5" />
              <circle cx="82.95" cy="82.95" r="1.5" /><circle cx="67.83" cy="93.05" r="1.5" />
              <circle cx="50" cy="96.6" r="1.5" /><circle cx="32.17" cy="93.05" r="1.5" />
              <circle cx="17.05" cy="82.95" r="1.5" /><circle cx="6.95" cy="67.83" r="1.5" />
              <circle cx="3.4" cy="50" r="1.5" /><circle cx="6.95" cy="32.17" r="1.5" />
              <circle cx="17.05" cy="17.05" r="1.5" /><circle cx="32.17" cy="6.95" r="1.5" />
            </g>
          </svg>

          <div
            style={{
              position: "absolute",
              inset: "7%",
              zIndex: 1,
              borderRadius: "50%",
              overflow: "hidden",
              transform: `rotate(${rotation}deg)`,
              transition: "transform 4.6s cubic-bezier(.12, .82, .18, 1)",
              willChange: "transform",
            }}
          >
            <svg viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <path d="M50 50L50 0A50 50 0 0 1 85.355 14.645Z" fill="#0F4726" />
              <path d="M50 50L85.355 14.645A50 50 0 0 1 100 50Z" fill="#101F17" />
              <path d="M50 50L100 50A50 50 0 0 1 85.355 85.355Z" fill="#0F4726" />
              <path d="M50 50L85.355 85.355A50 50 0 0 1 50 100Z" fill="#101F17" />
              <path d="M50 50L50 100A50 50 0 0 1 14.645 85.355Z" fill="#0F4726" />
              <path d="M50 50L14.645 85.355A50 50 0 0 1 0 50Z" fill="#101F17" />
              <path d="M50 50L0 50A50 50 0 0 1 14.645 14.645Z" fill="#0F4726" />
              <path d="M50 50L14.645 14.645A50 50 0 0 1 50 0Z" fill="#101F17" />
              <circle cx="50" cy="50" r="49.6" fill="none" stroke="rgba(43,251,118,0.45)" strokeWidth="0.6" />
            </svg>
            {SPIN_SEGMENTS.map((amt, i) => {
              const onHot = i % 2 === 0;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 2,
                    pointerEvents: "none",
                    transform: `rotate(${ANGLES[i]}deg)`,
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "8%",
                      width: 64,
                      transform: "translateX(-50%)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 2,
                      textAlign: "center",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-heading), sans-serif",
                        fontSize: 14,
                        fontWeight: 800,
                        color: onHot ? "#FFFFFF" : "var(--primary)",
                      }}
                    >
                      ₹{amt}
                    </span>
                    <span style={{ fontSize: 8.5, fontWeight: 700, color: onHot ? "rgba(255,255,255,0.82)" : "var(--text-secondary)" }}>
                      Cash
                    </span>
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={doSpin}
            aria-label="Spin"
            style={{
              position: "absolute",
              inset: "35%",
              zIndex: 5,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              border: "4px solid var(--bg-primary)",
              borderRadius: "50%",
              background: "var(--primary)",
              color: "var(--primary-ink)",
              boxShadow: "0 8px 18px rgba(0,0,0,0.7), 0 0 18px rgba(43,251,118,0.5)",
              filter: chances <= 0 ? "grayscale(.6) brightness(.75)" : undefined,
            }}
          >
            <b style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 800, lineHeight: 1 }}>
              SPIN
            </b>
            <span style={{ marginTop: 2, fontSize: 10, fontWeight: 800 }}>GO</span>
          </button>
        </div>
      </section>

      <div className="wrap">
        <div
          style={{
            position: "relative",
            zIndex: 4,
            display: "flex",
            alignItems: "center",
            gap: 14,
            margin: "-34px 0 0",
            padding: "14px 14px 14px 16px",
            borderRadius: 24,
            background: "var(--bg-card)",
            border: "1px solid var(--border-glow)",
            boxShadow: "var(--glow-shadow)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                borderRadius: 14,
                background: "rgba(43,251,118,0.16)",
                color: "var(--primary)",
              }}
            >
              <Icon name="disc" size={22} />
            </div>
            <div>
              <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 26, fontWeight: 800, lineHeight: 1 }}>
                {chances}
              </div>
              <div style={{ marginTop: 3, fontSize: 11, fontWeight: 600, color: "var(--text-muted)" }}>
                Spins left
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={chances <= 0 || spinning}
            onClick={doSpin}
            style={{
              flex: 1,
              height: 50,
              borderRadius: 17,
              background: chances <= 0 ? "#18281E" : "var(--primary)",
              color: chances <= 0 ? "var(--text-muted)" : "var(--primary-ink)",
              fontFamily: "var(--font-heading), sans-serif",
              fontSize: 15.5,
              fontWeight: 800,
              boxShadow: chances <= 0 ? "none" : "var(--raised-btn)",
              cursor: chances <= 0 ? "not-allowed" : "pointer",
            }}
          >
            {spinning ? "Spinning..." : chances <= 0 ? "No spins left" : "Spin now"}
          </button>
        </div>

        <div style={{ margin: "10px 4px 0", fontSize: 12, fontWeight: 600, color: "var(--primary)", textAlign: "center" }}>
          {activePlans <= 0
            ? "Buy any AI plan to unlock your 1 free daily spin!"
            : spunToday > 0
            ? "Today's Lucky Spin completed! Come back tomorrow for another free spin."
            : "You have 1 free spin ready! Tap SPIN GO to win ₹200 – ₹400 cash."}
        </div>

        <div className="ai-card">
          <h2 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 800 }}>
            How it works
          </h2>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
            Spin daily and win up to ₹400 instant wallet reward
          </div>

          <ul style={{ listStyle: "none", marginTop: 14 }}>
            {[
              { n: "1", ic: "cpu", t: "Activate an AI Plan", d: "Any active AI model subscription unlocks daily spins", win: false },
              { n: "2", ic: "refresh-cw", t: "Press SPIN once a day", d: "Receive 1 complimentary cash spin every 24 hours", win: false },
              { n: "3", ic: "award", t: "Instant Wallet Credit", d: "Winnings are added directly to your withdrawable balance", win: true },
            ].map((s, idx) => (
              <li
                key={s.n}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  paddingBottom: idx < 2 ? 16 : 0,
                }}
              >
                <span
                  style={{
                    position: "relative",
                    display: "flex",
                    flexShrink: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    width: 44,
                    height: 44,
                    borderRadius: 15,
                    background: s.win ? "var(--primary)" : "var(--bg-secondary)",
                    border: s.win ? "none" : "1px solid var(--border-color)",
                    color: s.win ? "var(--primary-ink)" : "var(--primary)",
                  }}
                >
                  <Icon name={s.ic} size={20} />
                  <span
                    style={{
                      position: "absolute",
                      right: -4,
                      top: -4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 18,
                      height: 18,
                      border: "2px solid var(--bg-card)",
                      borderRadius: "50%",
                      background: "var(--primary)",
                      fontSize: 9.5,
                      fontWeight: 800,
                      color: "var(--primary-ink)",
                    }}
                  >
                    {s.n}
                  </span>
                </span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{s.t}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{s.d}</div>
                </div>
              </li>
            ))}
          </ul>

          <Link
            href="/"
            className="btn-primary-block"
            style={{
              marginTop: 16,
              height: 46,
              fontSize: 13.5,
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-glow)",
              boxShadow: "none",
              color: "var(--primary)",
            }}
          >
            Explore AI Plans
          </Link>
        </div>

        <div className="ai-card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 16, fontWeight: 800 }}>
            Reward segments
          </h2>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
            8 guaranteed cash prizes on the wheel
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginTop: 14 }}>
            {SPIN_SEGMENTS.map((amt, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  minHeight: 70,
                  padding: "8px 4px",
                  border: "1px solid var(--border-color)",
                  borderRadius: 16,
                  background: "var(--bg-secondary)",
                  textAlign: "center",
                }}
              >
                <Icon name="gift" size={18} style={{ color: "var(--primary)" }} />
                <span style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 13, fontWeight: 800, color: "#FFFFFF" }}>
                  ₹{amt}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Result Modal */}
      {result && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10002,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "rgba(4,10,6,0.82)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 320,
              padding: "58px 22px 22px",
              borderRadius: 28,
              background: "var(--bg-card)",
              border: "1px solid var(--border-glow)",
              textAlign: "center",
              boxShadow: "0 30px 60px -15px rgba(0,0,0,0.9)",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: -42,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 84,
                height: 84,
                border: "5px solid var(--bg-primary)",
                borderRadius: "50%",
                background: "var(--primary)",
                color: "var(--primary-ink)",
                fontSize: 36,
                transform: "translateX(-50%)",
              }}
            >
              🏆
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary)" }}>You Won</div>
            <div style={{ marginTop: 4, fontFamily: "var(--font-heading), sans-serif", fontSize: 36, fontWeight: 800, color: "var(--primary)" }}>
              {result.label}
            </div>
            <div style={{ marginTop: 8, fontSize: 12.5, color: "var(--text-secondary)" }}>{result.msg}</div>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                router.refresh();
              }}
              className="btn-primary-block"
              style={{ marginTop: 20, height: 48 }}
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
