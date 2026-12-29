export const CURRENCY_SYMBOL = "₹";

export function formatMoney(amount: number | string | null | undefined, showSymbol = true): string {
  const val = Number(amount ?? 0);
  if (!Number.isFinite(val)) return showSymbol ? `${CURRENCY_SYMBOL}0` : "0";
  const isWhole = Math.abs(val - Math.round(val)) < 0.001;
  const formatted = val.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
  return showSymbol ? `${CURRENCY_SYMBOL}${formatted}` : formatted;
}

export function formatMoneyFull(amount: number | string | null | undefined, showSymbol = true): string {
  const val = Number(amount ?? 0);
  if (!Number.isFinite(val)) return showSymbol ? `${CURRENCY_SYMBOL}0.00` : "0.00";
  const formatted = val.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return showSymbol ? `${CURRENCY_SYMBOL}${formatted}` : formatted;
}

export function generateOrderNumber(prefix = "ORD"): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function generateReferralCode(): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `MARCO${rand}`;
}

export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return `+${digits}`;
}

export function maskPhone(phone: string): string {
  const clean = phone.replace(/\D/g, "");
  if (clean.length < 6) return clean;
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

export function sanitizeRedirect(raw: string | null | undefined): string {
  const val = (raw ?? "/").replace(/[\r\n]/g, "").trim();
  if (!val || /^(?:https?:)?\/\//i.test(val) || !val.startsWith("/")) {
    return "/";
  }
  return val;
}

export function buildUpiUri(upiId: string, merchantName: string, amount: number, note: string): string {
  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateOnly(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const SPIN_SEGMENTS = [200, 250, 300, 350, 400, 250, 300, 200] as const;
