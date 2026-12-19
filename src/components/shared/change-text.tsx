import { formatPercent, formatSignedCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

export function changeTone(v: number | null | undefined) {
  if (v === null || v === undefined || v === 0) return "text-muted-foreground";
  return v > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";
}

/** Hiển thị biến động: "+1.234 ₫ (+2,15%)" với màu xanh/đỏ. */
export function ChangeText({
  value,
  pct,
  currency,
  className,
  stacked = false,
}: {
  value: number | null;
  pct: number | null;
  currency?: string;
  className?: string;
  stacked?: boolean;
}) {
  if (value === null && pct === null) return <span className="text-muted-foreground">—</span>;
  const tone = changeTone(value ?? pct);
  return (
    <span className={cn("tabular-nums", tone, stacked ? "flex flex-col items-end" : "inline-flex gap-1", className)}>
      {value !== null && currency && <span>{formatSignedCurrency(value, currency)}</span>}
      {pct !== null && <span className={cn(stacked && value !== null && "text-xs")}>{value !== null && currency && !stacked ? `(${formatPercent(pct, { signed: true })})` : formatPercent(pct, { signed: true })}</span>}
    </span>
  );
}
