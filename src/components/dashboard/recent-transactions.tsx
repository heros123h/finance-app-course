import Link from "next/link";
import { Receipt } from "lucide-react";
import { CategoryIcon } from "@/components/shared/category-icon";
import { TransactionAmount } from "@/components/transactions/transaction-table";
import type { TransactionRow } from "@/components/transactions/types";
import { formatDate } from "@/lib/dates";
import { Button } from "@/components/ui/button";

export function RecentTransactions({ rows }: { rows: TransactionRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
        <Receipt className="size-6" />
        Chưa có giao dịch nào.
        <Button asChild size="sm" variant="outline">
          <Link href="/transactions">Đến trang giao dịch</Link>
        </Button>
      </div>
    );
  }
  return (
    <ul className="divide-y">
      {rows.map((tx) => (
        <li key={tx.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
          <CategoryIcon icon={tx.category.icon} color={tx.category.color} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{tx.note || tx.category.name}</p>
            <p className="text-xs text-muted-foreground">
              {tx.category.name} · {formatDate(new Date(tx.date))}
            </p>
          </div>
          <TransactionAmount tx={tx} className="text-sm" />
        </li>
      ))}
    </ul>
  );
}
