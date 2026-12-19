import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { CategoryIcon } from "@/components/shared/category-icon";
import { DueBadge } from "@/components/subscriptions/due-badge";
import { RecordPaymentButton } from "@/components/subscriptions/record-payment-button";
import type { RecurringRow } from "@/components/subscriptions/types";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/dates";
import { Button } from "@/components/ui/button";

export function UpcomingBills({ items }: { items: RecurringRow[] }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <CalendarCheck className="size-6" />
        Chưa có khoản định kỳ nào.
        <Button asChild size="sm" variant="outline">
          <Link href="/subscriptions">Thêm phí định kỳ</Link>
        </Button>
      </div>
    );
  }
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <CategoryIcon icon={item.category.icon} color={item.category.color} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{item.name}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {formatDate(new Date(item.nextDueDate))}
              <DueBadge date={new Date(item.nextDueDate)} />
            </div>
          </div>
          <span className="font-semibold tabular-nums">{formatCurrency(item.amount, item.currency)}</span>
          <RecordPaymentButton id={item.id} label="Đã thanh toán" size="xs" />
        </li>
      ))}
    </ul>
  );
}
