"use client";

import { useState } from "react";
import { Pencil, Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { CategoryOption } from "@/components/shared/types";
import { deleteTransaction } from "@/actions/transaction.actions";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { TransactionFormModal } from "./transaction-form-modal";
import type { TransactionRow } from "./types";

export function TransactionAmount({ tx, className }: { tx: Pick<TransactionRow, "type" | "amount" | "currency">; className?: string }) {
  const income = tx.type === "INCOME";
  return (
    <span className={cn("font-medium tabular-nums", income ? "text-emerald-600 dark:text-emerald-400" : "text-foreground", className)}>
      {income ? "+" : "−"}
      {formatCurrency(tx.amount, tx.currency)}
    </span>
  );
}

export function TransactionTable({ rows, categories }: { rows: TransactionRow[]; categories: CategoryOption[] }) {
  const [editing, setEditing] = useState<TransactionRow | null>(null);

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-28">Ngày</TableHead>
            <TableHead>Danh mục</TableHead>
            <TableHead className="hidden md:table-cell">Ghi chú</TableHead>
            <TableHead className="text-right">Số tiền</TableHead>
            <TableHead className="w-24 text-right">
              <span className="sr-only">Hành động</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((tx) => (
            <TableRow key={tx.id}>
              <TableCell className="text-muted-foreground tabular-nums">{formatDate(new Date(tx.date))}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <CategoryIcon icon={tx.category.icon} color={tx.category.color} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tx.category.name}</p>
                    {tx.note && <p className="truncate text-xs text-muted-foreground md:hidden">{tx.note}</p>}
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden max-w-xs md:table-cell">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  {tx.recurringId && <Repeat className="size-3.5 shrink-0" aria-label="Từ khoản định kỳ" />}
                  <span className="truncate">{tx.note || "—"}</span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <TransactionAmount tx={tx} />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label="Sửa" onClick={() => setEditing(tx)}>
                    <Pencil />
                  </Button>
                  <ConfirmDialog
                    title="Xóa giao dịch này?"
                    description={`${tx.category.name} · ${formatCurrency(tx.amount, tx.currency)} · ${formatDate(new Date(tx.date))}. Hành động này không thể hoàn tác.`}
                    onConfirm={async () => {
                      const res = await deleteTransaction(tx.id);
                      if (res.ok) toast.success(res.message);
                      else toast.error(res.error);
                      return res.ok;
                    }}
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label="Xóa" className="text-muted-foreground hover:text-destructive">
                        <Trash2 />
                      </Button>
                    }
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TransactionFormModal
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        categories={categories}
        transaction={editing}
      />
    </>
  );
}
