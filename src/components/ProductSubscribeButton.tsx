"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/format";
import { showToast } from "@/components/Toast";

export function ProductSubscribeButton({
  productId,
  productName,
  price,
  balance,
}: {
  productId: string;
  productName: string;
  price: number;
  balance: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBuy() {
    if (!window.confirm(`Confirm activation of ${productName} for ${formatMoney(price)}?`)) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await fetch("/api/products/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId }),
      });
      const res = await resp.json();
      setLoading(false);
      if (res.ok) {
        showToast(res.message || "Activated successfully!", "success");
        router.push("/my-modules");
        router.refresh();
      } else {
        setError(res.message || "Purchase failed.");
      }
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <>
      {error && (
        <div
          style={{
            background: "rgba(239,68,68,0.15)",
            border: "1px solid var(--error)",
            color: "var(--error)",
            padding: 14,
            borderRadius: 14,
            fontSize: 13,
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>✕ Purchase Notice</div>
          {error}
        </div>
      )}
      {balance >= price ? (
        <button
          type="button"
          className="btn-primary-block"
          onClick={handleBuy}
          disabled={loading}
        >
          {loading ? "Processing..." : `Buy Now (${formatMoney(price)})`}
        </button>
      ) : (
        <Link
          href={`/recharge?amount=${encodeURIComponent(price)}&item=${productId}`}
          className="btn-primary-block"
        >
          Recharge {formatMoney(price - balance)} via UPI QR
        </Link>
      )}
    </>
  );
}
