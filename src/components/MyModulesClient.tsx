"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { copyToClipboard, showToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";
import type { SubscriptionRow } from "@/lib/types";

export function MyModulesClient({
  subscriptions,
  totalInvested,
  dailyIncomeSum,
  activePlansCount,
}: {
  subscriptions: SubscriptionRow[];
  totalInvested: number;
  dailyIncomeSum: number;
  activePlansCount: number;
}) {
  const [countdown, setCountdown] = useState("00:00:00");
  const [activeTool, setActiveTool] = useState<{ name: string; model: string } | null>(null);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState("");

  useEffect(() => {
    const pad = (v: number) => (v < 10 ? `0${v}` : `${v}`);
    const tick = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      const diff = Math.max(0, midnight.getTime() - now.getTime());
      setCountdown(
        `${pad(Math.floor(diff / 3600000))}:${pad(Math.floor((diff % 3600000) / 60000))}:${pad(Math.floor((diff % 60000) / 1000))}`
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  function runAISimulation() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      showToast("Please type a prompt first", "error");
      return;
    }
    const model = activeTool?.model ?? "GPT-4o";
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      setOutput(
        `⚡ [${model} Output]\n\nPrompt: "${trimmed}"\n\n` +
          `• Executive Angle: High-impact response generated via Marco AI Tools low-latency compute cluster.\n` +
          `• Action Plan: Deploy this asset immediately across your campaigns for maximum conversion velocity.`
      );
      showToast("Output generated!", "success");
    }, 900);
  }

  return (
    <>
      <div className="hero">
        <div className="top">
          <div className="top__title">My Orders</div>
        </div>
        <div className="hero__body">
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              marginTop: 8,
              padding: "8px 15px",
              borderRadius: 14,
              background: "rgba(6, 13, 9, 0.45)",
              border: "1px solid rgba(43, 251, 118, 0.4)",
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <Icon name="clock" size={15} style={{ color: "var(--primary)" }} />
            Income Time{" "}
            <b style={{ fontFamily: "ui-monospace, monospace", fontSize: 14, fontWeight: 800, color: "var(--primary)" }}>
              {countdown}
            </b>
          </span>
        </div>
      </div>

      <div className="sum-card-3">
        <div className="sum-cell">
          <span className="sum-ic">
            <Icon name="credit-card" size={17} />
          </span>
          <div className="sum-v">{formatMoney(totalInvested)}</div>
          <div className="sum-k">Total invested</div>
        </div>
        <div className="sum-cell">
          <span className="sum-ic">
            <Icon name="trending-up" size={17} />
          </span>
          <div className="sum-v" style={{ color: "var(--primary)" }}>
            {formatMoney(dailyIncomeSum)}
          </div>
          <div className="sum-k">Daily income</div>
        </div>
        <div className="sum-cell">
          <span className="sum-ic">
            <Icon name="cpu" size={17} />
          </span>
          <div className="sum-v">{activePlansCount}</div>
          <div className="sum-k">Active plans</div>
        </div>
      </div>

      <div className="wrap" style={{ marginTop: 16 }}>
        {subscriptions.length === 0 ? (
          <div className="ai-card" style={{ textAlign: "center", padding: "38px 20px" }}>
            <div
              style={{
                width: 68,
                height: 68,
                margin: "0 auto 14px",
                borderRadius: "50%",
                background: "rgba(43,251,118,0.14)",
                border: "1px solid var(--border-glow)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--primary)",
              }}
            >
              <Icon name="cpu" size={32} />
            </div>
            <h3 style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 17, fontWeight: 800 }}>
              No plans yet
            </h3>
            <p style={{ marginTop: 6, fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
              You haven&apos;t activated any AI plan yet.
              <br />
              Activate an AI model plan to start earning daily returns.
            </p>
            <Link href="/" className="btn-buy" style={{ marginTop: 16, padding: "10px 24px", fontSize: 13 }}>
              Explore plans <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 2px 12px" }}>
              <span style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 15.5, fontWeight: 800 }}>
                Active AI Plans
              </span>
              <span
                style={{
                  padding: "2px 9px",
                  borderRadius: 10,
                  background: "rgba(43,251,118,0.15)",
                  color: "var(--primary)",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                {subscriptions.length}
              </span>
            </div>

            {subscriptions.map((sub) => {
              const isActive = sub.status === "active";
              const duration = Math.max(1, Number(sub.duration_days ?? 1));
              const credited = Number(sub.days_credited ?? 0);
              const pct = Math.min(100, Math.round((credited / duration) * 100));

              return (
                <div
                  key={sub.id}
                  style={{
                    overflow: "hidden",
                    borderRadius: 24,
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-glow)",
                    boxShadow: "var(--glow-shadow)",
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "15px 15px 12px" }}>
                    <div
                      style={{
                        position: "relative",
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 64,
                        height: 64,
                        borderRadius: "50%",
                        background: "var(--primary)",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          inset: 4,
                          borderRadius: "50%",
                          background: "var(--bg-card)",
                        }}
                      />
                      <div
                        style={{
                          position: "relative",
                          zIndex: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 50,
                          height: 50,
                          borderRadius: "50%",
                          background: "rgba(43,251,118,0.14)",
                          color: "var(--primary)",
                        }}
                      >
                        <Icon name={sub.icon || "cpu"} size={22} />
                      </div>
                      <span
                        style={{
                          position: "absolute",
                          right: -4,
                          bottom: -2,
                          zIndex: 3,
                          padding: "2px 7px",
                          border: "2px solid var(--bg-card)",
                          borderRadius: 10,
                          background: "var(--primary)",
                          fontSize: 10,
                          fontWeight: 800,
                          color: "var(--primary-ink)",
                        }}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: "var(--font-heading), sans-serif", fontSize: 14.5, fontWeight: 800 }}>
                        {sub.product_name}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700, marginTop: 2 }}>
                        Model: {sub.ai_model || "GPT-4o"}
                      </div>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          marginTop: 6,
                          padding: "3px 10px",
                          borderRadius: 10,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isActive ? "rgba(43,251,118,0.14)" : "rgba(255,255,255,0.08)",
                          color: isActive ? "var(--primary)" : "var(--text-secondary)",
                        }}
                      >
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: "50%",
                            background: isActive ? "var(--primary)" : "var(--text-muted)",
                          }}
                        />
                        {isActive ? "Running" : sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4,1fr)",
                      margin: "0 12px 12px",
                      borderRadius: 16,
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <div style={{ padding: "10px 4px", textAlign: "center" }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)" }}>Price</div>
                      <div style={{ marginTop: 3, fontFamily: "var(--font-heading), sans-serif", fontSize: 13, fontWeight: 800 }}>
                        {formatMoney(sub.price_paid)}
                      </div>
                    </div>
                    <div style={{ padding: "10px 4px", textAlign: "center", borderLeft: "1px solid var(--line-soft)" }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)" }}>Daily</div>
                      <div style={{ marginTop: 3, fontFamily: "var(--font-heading), sans-serif", fontSize: 13, fontWeight: 800, color: "var(--primary)" }}>
                        {formatMoney(sub.daily_income)}
                      </div>
                    </div>
                    <div style={{ padding: "10px 4px", textAlign: "center", borderLeft: "1px solid var(--line-soft)" }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)" }}>Earned</div>
                      <div style={{ marginTop: 3, fontFamily: "var(--font-heading), sans-serif", fontSize: 13, fontWeight: 800, color: "var(--success)" }}>
                        {formatMoney(sub.income_collected)}
                      </div>
                    </div>
                    <div style={{ padding: "10px 4px", textAlign: "center", borderLeft: "1px solid var(--line-soft)" }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)" }}>Total</div>
                      <div style={{ marginTop: 3, fontFamily: "var(--font-heading), sans-serif", fontSize: 13, fontWeight: 800 }}>
                        {formatMoney(sub.total_income)}
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: "0 14px 14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-secondary)", fontWeight: 600, marginBottom: 5 }}>
                      <span>Settlement Progress</span>
                      <b style={{ color: "var(--primary)", fontWeight: 800 }}>
                        {credited} / {duration} Days
                      </b>
                    </div>
                    <div style={{ height: 6, background: "var(--bg-secondary)", borderRadius: 20, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.max(5, pct)}%`, background: "var(--primary)", borderRadius: 20 }} />
                    </div>

                    {isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool({ name: sub.product_name || "Marco AI Engine", model: sub.ai_model || "GPT-4o" });
                          setPrompt("");
                          setOutput("");
                        }}
                        className="btn-primary-block"
                        style={{ marginTop: 12, padding: 11, fontSize: 13 }}
                      >
                        <Icon name="play" size={14} /> Launch {sub.ai_model || "AI Model"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Live AI Model Workspace Sandbox Modal */}
      <div className={`verification-modal-overlay ${activeTool ? "show" : ""}`}>
        <div className="verification-modal" style={{ maxWidth: 450, textAlign: "left" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
              borderBottom: "1px solid var(--border-color)",
              paddingBottom: 10,
            }}
          >
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>
                {activeTool?.name ?? "Marco AI Engine"}
              </h3>
              <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600 }}>
                Active Model: {activeTool?.model ?? "GPT-4o"} • GPU Online
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              style={{ background: "transparent", color: "var(--text-secondary)", fontSize: 18 }}
            >
              ✕
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Input Prompt / Instructions</label>
            <textarea
              className="form-input"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask GPT-4o / Claude 3.5 to write copy, generate code, or build a marketing strategy..."
            />
          </div>

          <button
            type="button"
            onClick={runAISimulation}
            disabled={generating}
            className="btn-primary-block"
            style={{ padding: 12, marginBottom: 14 }}
          >
            {generating ? (
              `⚡ Running ${activeTool?.model ?? "AI"}...`
            ) : (
              <>
                <Icon name="zap" size={15} /> Generate with Marco AI
              </>
            )}
          </button>

          {output && (
            <div
              style={{
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-glow)",
                borderRadius: 14,
                padding: 14,
                maxHeight: 200,
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: "var(--success)", fontWeight: 700 }}>✓ Generated Output</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(output)}
                  className="btn-copy"
                >
                  Copy
                </button>
              </div>
              <div style={{ fontSize: 12.5, color: "#fff", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {output}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
