"use client";

import { useState, useTransition } from "react";
import { CalendarClock, MoreVertical, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/shared/category-icon";
import type { CategoryOption } from "@/components/shared/types";
import { deleteRecurring, toggleRecurringActive } from "@/actions/subscription.actions";
import { formatCurrency, monthlyEquivalent } from "@/lib/currency";
import { formatDate, getDueStatus } from "@/lib/dates";
import { BILLING_CYCLE_LABEL, type BillingCycle } from "@/lib/validations";
import { cn } from "@/lib/utils";
import { DueBadge } from "./due-badge";
import { RecordPaymentButton } from "./record-payment-button";
import { SubscriptionFormModal } from "./subscription-form-modal";
import type { RecurringRow } from "./types";

export function SubscriptionList({ items, categories }: { items: RecurringRow[]; categories: CategoryOption[] }) {
  const [editing, setEditing] = useState<RecurringRow | null>(null);
  const [deleting, setDeleting] = useState<RecurringRow | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
    });

  return (
    <>
      <div className="grid gap-3">
        {items.map((item) => {
          const due = new Date(item.nextDueDate);
          const status = getDueStatus(due).status;
          const urgent = item.isActive && (status === "overdue" || status === "today");
          const soon = item.isActive && status === "soon";
          return (
            <Card
              key={item.id}
              size="sm"
              className={cn(
                "flex flex-col gap-3 px-4 sm:flex-row sm:items-center",
                !item.isActive && "opacity-60",
                urgent && "ring-red-500/40 dark:ring-red-500/40",
                soon && "ring-yellow-500/40",
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <CategoryIcon icon={item.category.icon} color={item.category.color} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{item.name}</p>
                    {!item.isActive && <Badge variant="outline">Tạm dừng</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.category.name} · {BILLING_CYCLE_LABEL[item.billingCycle as BillingCycle] ?? item.billingCycle}
                    {item.note ? ` · ${item.note}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="font-semibold tabular-nums">{formatCurrency(item.amount, item.currency)}</p>
                  {item.billingCycle !== "MONTHLY" && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      ≈ {formatCurrency(monthlyEquivalent(item.amount, item.billingCycle), item.currency)}/tháng
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-start gap-1 sm:items-end">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarClock className="size-3.5" /> {formatDate(due)}
                  </span>
                  {item.isActive && <DueBadge date={due} />}
                </div>
                <div className="flex items-center gap-1">
                  <RecordPaymentButton id={item.id} disabled={!item.isActive} />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Thêm hành động" disabled={pending}>
                        <MoreVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing(item)}>
                        <Pencil /> Sửa
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => run(() => toggleRecurringActive(item.id, !item.isActive))}>
                        {item.isActive ? <Pause /> : <Play />}
                        {item.isActive ? "Tạm dừng" : "Kích hoạt lại"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(item)}>
                        <Trash2 /> Xóa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <SubscriptionFormModal open={!!editing} onOpenChange={(o) => !o && setEditing(null)} categories={categories} item={editing} />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa khoản định kỳ “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Các giao dịch đã ghi nhận trước đây vẫn được giữ lại. Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = deleting;
                if (target) run(() => deleteRecurring(target.id));
                setDeleting(null);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
