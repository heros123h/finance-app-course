"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps, type TooltipValueType } from "recharts";
import { formatCurrency } from "@/lib/currency";

export type CashflowPoint = { label: string; income: number; expense: number };

const SERIES = [
  { key: "income", name: "Thu nhập", color: "var(--chart-income)" },
  { key: "expense", name: "Chi tiêu", color: "var(--chart-expense)" },
] as const;

function compact(v: number, currency: string) {
  if (currency === "USD") return v >= 1000 ? `$${(v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `$${v}`;
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tỷ`;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toLocaleString("vi-VN", { maximumFractionDigits: 0 })}k`;
  return String(v);
}

function ChartTooltip({ active, payload, label, currency }: TooltipContentProps<TooltipValueType, string | number> & { currency: string }) {
  if (!active || !payload?.length) return null;
  const income = Number(payload.find((p) => p.dataKey === "income")?.value ?? 0);
  const expense = Number(payload.find((p) => p.dataKey === "expense")?.value ?? 0);
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-medium">{label}</p>
      {SERIES.map((s) => (
        <div key={s.key} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
          <span className="tabular-nums">{formatCurrency(s.key === "income" ? income : expense, currency)}</span>
        </div>
      ))}
      <div className="mt-1 flex justify-between gap-4 border-t pt-1">
        <span className="text-muted-foreground">Chênh lệch</span>
        <span className="font-medium tabular-nums">{formatCurrency(income - expense, currency)}</span>
      </div>
    </div>
  );
}

export function CashflowChart({ data, currency }: { data: CashflowPoint[]; currency: string }) {
  return (
    <div>
      <div className="mb-3 flex gap-4 text-xs text-muted-foreground">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickFormatter={(v: number) => compact(v, currency)}
            />
            <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={(props) => <ChartTooltip {...props} currency={currency} />} />
            {SERIES.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={28} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
