"use client";

import { useEffect, useState } from "react";

export type ToastPayload = {
  message: string;
  type?: "info" | "success" | "error";
  duration?: number;
};

let listeners: Array<(p: ToastPayload) => void> = [];

export function showToast(
  message: string,
  type: "info" | "success" | "error" = "info",
  duration = 3000
) {
  for (const fn of listeners) {
    fn({ message, type, duration });
  }
}

export async function copyToClipboard(
  text: string,
  message = "Copied to clipboard!"
) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast(message, "success");
  } catch {
    showToast("Failed to copy", "error");
  }
}

export function ToastHost() {
  const [toast, setToast] = useState<(ToastPayload & { visible: boolean }) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handler = (p: ToastPayload) => {
      setToast({ ...p, visible: true });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setToast((prev) => (prev ? { ...prev, visible: false } : null));
      }, p.duration ?? 3000);
    };
    listeners.push(handler);
    return () => {
      listeners = listeners.filter((l) => l !== handler);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  const cls =
    toast.type === "success"
      ? "toast-success"
      : toast.type === "error"
      ? "toast-error"
      : "";
  const icon =
    toast.type === "success" ? "✓ " : toast.type === "error" ? "✕ " : "⚡ ";

  return (
    <div className={`toast-box ${cls} ${toast.visible ? "show" : ""}`}>
      {icon}
      {toast.message}
    </div>
  );
}
