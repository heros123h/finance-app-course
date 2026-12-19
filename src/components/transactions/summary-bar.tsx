import { ArrowDownRight, ArrowUpRight, Scale } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatSignedCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

export function SummaryBar({
  income,
  expense,
  currency,
}: {
  income: number;
  expense: number;
  currency: string;
}) {
  const diff = income - expense;
  const items = [
    { label: "Tổng thu", value: formatCurrency(income, currency), icon: ArrowUpRight, tone: "text-emerald-600 dark:text-emerald-400" },
    { label: "Tổng chi", value: formatCurrency(expense, currency), icon: ArrowDownRight, tone: "text-rose-600 dark:text-rose-400" },
    {
      label: "Chênh lệch (Thu − Chi)",
      value: formatSignedCurrency(diff, currency),
      icon: Scale,
      tone: diff >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400",
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(({ label, value, icon: Icon, tone }) => (
        <Card key={label} size="sm">
          <CardContent className="flex items-center gap-3">
            <div className={cn("flex size-9 items-center justify-center rounded-lg bg-muted", tone)}>
              <Icon className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={cn("truncate text-lg font-semibold tabular-nums", label.startsWith("Chênh") && tone)}>{value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
