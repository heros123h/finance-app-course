"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, type TooltipContentProps, type TooltipValueType } from "recharts";
import { formatCurrency, formatPercent } from "@/lib/currency";

export type CategorySlice = { id: string; name: string; color: string; value: number };

function SliceTooltip({ active, payload, currency, total }: TooltipContentProps<TooltipValueType, string | number> & { currency: string; total: number }) {
  if (!active || !payload?.length) return null;
  const s = payload[0].payload as CategorySlice;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="flex items-center gap-1.5 font-medium">
        <span className="size-2 rounded-sm" style={{ background: s.color }} />
        {s.name}
      </p>
      <p className="tabular-nums">
        {formatCurrency(s.value, currency)} · {formatPercent((s.value / total) * 100, { digits: 1 })}
      </p>
    </div>
  );
}

export function CategoryPieChart({ data, currency }: { data: CategorySlice[]; currency: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
      <div className="relative mx-auto h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 1.5 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              cornerRadius={3}
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.id} fill={d.color} />
              ))}
            </Pie>
            <Tooltip content={(props) => <SliceTooltip {...props} currency={currency} total={total} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-muted-foreground">Tổng chi</span>
          <span className="text-sm font-semibold tabular-nums">{formatCurrency(total, currency)}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.id} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: d.color }} />
            <span className="min-w-0 flex-1 truncate">{d.name}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{formatPercent((d.value / total) * 100, { digits: 1 })}</span>
            <span className="shrink-0 text-right tabular-nums">{formatCurrency(d.value, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
