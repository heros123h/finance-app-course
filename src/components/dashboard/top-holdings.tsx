import Link from "next/link";
import { LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChangeText } from "@/components/shared/change-text";
import { formatCurrency, formatPercent } from "@/lib/currency";
import type { HoldingMetrics } from "@/lib/portfolio-calc";

export function TopHoldings({ rows, currency }: { rows: HoldingMetrics[]; currency: string }) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
        <LineChart className="size-6" />
        Chưa có cổ phiếu nào trong danh mục.
        <Button asChild size="sm" variant="outline">
          <Link href="/portfolio">Thêm mã cổ phiếu đầu tiên</Link>
        </Button>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {rows.map((h) => (
        <li key={h.id} className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{h.ticker}</p>
              <p className="truncate text-xs text-muted-foreground">{h.companyName ?? "—"}</p>
            </div>
            <div className="text-right">
              <p className="tabular-nums">{formatCurrency(h.marketValueBase, currency)}</p>
              <ChangeText value={null} pct={h.dayChangePct} className="text-xs" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, h.weight)}%` }} />
            </div>
            <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">{formatPercent(h.weight, { digits: 1 })}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
