import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  icon: Icon,
  footer,
  valueClassName,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  footer?: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{label}</span>
          <Icon className="size-4" />
        </div>
        <p className={cn("truncate text-2xl font-semibold tracking-tight tabular-nums", valueClassName)}>{value}</p>
        {footer && <div className="text-xs text-muted-foreground">{footer}</div>}
      </CardContent>
    </Card>
  );
}
