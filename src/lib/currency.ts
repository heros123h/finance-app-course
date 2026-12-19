import type { BillingCycle, Currency } from "./validations";

const vndFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** VND: `15.000.000 ₫` — USD: `$1,250.50` */
export function formatCurrency(amount: number, currency: Currency | string = "VND"): string {
  return currency === "USD" ? usdFormatter.format(amount) : vndFormatter.format(Math.round(amount));
}

/** Định dạng có dấu +/- phía trước (dùng cho lãi/lỗ, biến động). */
export function formatSignedCurrency(amount: number, currency: Currency | string = "VND"): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "−" : "";
  return sign + formatCurrency(Math.abs(amount), currency);
}

export function formatPercent(value: number | null | undefined, { signed = false, digits = 2 } = {}): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const s = Math.abs(value).toLocaleString("vi-VN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = signed ? (value > 0 ? "+" : value < 0 ? "−" : "") : value < 0 ? "−" : "";
  return `${sign}${s}%`;
}

export function formatNumber(value: number, maxDigits = 4): string {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: maxDigits });
}

/** Định dạng giá cổ phiếu theo tiền tệ của mã. */
export function formatPrice(value: number | null | undefined, currency: Currency | string): string {
  if (value === null || value === undefined) return "—";
  return formatCurrency(value, currency);
}

/** Quy đổi giữa VND và USD theo tỷ giá `1 USD = rate VND`. */
export function convert(amount: number, from: Currency | string, to: Currency | string, usdToVndRate: number): number {
  if (from === to) return amount;
  if (from === "USD" && to === "VND") return amount * usdToVndRate;
  if (from === "VND" && to === "USD") return usdToVndRate > 0 ? amount / usdToVndRate : 0;
  return amount;
}

/** Quy đổi một khoản định kỳ về chi phí tương đương mỗi tháng. */
export function monthlyEquivalent(amount: number, cycle: BillingCycle | string): number {
  switch (cycle) {
    case "QUARTERLY":
      return amount / 3;
    case "YEARLY":
      return amount / 12;
    default:
      return amount;
  }
}

/** % thay đổi so với kỳ trước; null nếu kỳ trước = 0. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

// ---------- Đọc số tiền bằng chữ (Tiếng Việt) ----------
const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const UNITS = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ"];

function readTriple(n: number, full: boolean): string {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const parts: string[] = [];
  if (full || h > 0) parts.push(`${DIGITS[h]} trăm`);
  if (t > 1) {
    parts.push(`${DIGITS[t]} mươi`);
    if (u === 1) parts.push("mốt");
    else if (u === 4) parts.push("tư");
    else if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u]);
  } else if (t === 1) {
    parts.push("mười");
    if (u === 5) parts.push("lăm");
    else if (u > 0) parts.push(DIGITS[u]);
  } else if (u > 0) {
    if (full || h > 0) parts.push("lẻ");
    parts.push(DIGITS[u]);
  }
  return parts.join(" ");
}

/** VD: 15000000 → "Mười lăm triệu" */
export function numberToVietnameseWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "Không";
  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  if (groups.length > UNITS.length) return "";
  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const full = i < groups.length - 1; // các nhóm sau nhóm đầu phải đọc đủ "không trăm"
    words.push(readTriple(g, full) + UNITS[i]);
  }
  const s = words.join(" ").replace(/\s+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
