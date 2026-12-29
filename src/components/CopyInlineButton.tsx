"use client";

import { copyToClipboard } from "@/components/Toast";

export function CopyInlineButton({ text, label = "Copy", message = "Copied!" }: { text: string; label?: string; message?: string }) {
  return (
    <button
      type="button"
      onClick={() => copyToClipboard(text, message)}
      className="btn-copy"
      style={{ background: "rgba(6,13,9,0.55)" }}
    >
      {label}
    </button>
  );
}
