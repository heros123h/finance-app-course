"use client";

import { useEffect, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { MoneyInput } from "@/components/shared/money-input";
import { CategoryIcon } from "@/components/shared/category-icon";
import type { CategoryOption } from "@/components/shared/types";
import { createRecurring, updateRecurring } from "@/actions/subscription.actions";
import {
  BILLING_CYCLE_LABEL,
  BILLING_CYCLES,
  recurringSchema,
  type BillingCycle,
  type Currency,
  type RecurringInput,
} from "@/lib/validations";
import { formatCurrency, monthlyEquivalent } from "@/lib/currency";
import { toDateInput } from "@/lib/dates";
import type { RecurringRow } from "./types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  item?: RecurringRow | null;
  defaultCurrency?: Currency;
};

function defaults(item: RecurringRow | null | undefined, categories: CategoryOption[], currency: Currency): RecurringInput {
  if (item) {
    return {
      name: item.name,
      amount: item.amount,
      currency: item.currency as Currency,
      billingCycle: item.billingCycle as BillingCycle,
      nextDueDate: toDateInput(new Date(item.nextDueDate)),
      isActive: item.isActive,
      categoryId: item.categoryId,
      note: item.note ?? "",
    };
  }
  const subCat = categories.find((c) => c.name === "Phí đăng ký dịch vụ") ?? categories[0];
  return {
    name: "",
    amount: undefined as unknown as number,
    currency,
    billingCycle: "MONTHLY",
    nextDueDate: toDateInput(new Date()),
    isActive: true,
    categoryId: subCat?.id ?? "",
    note: "",
  };
}

export function SubscriptionFormModal({ open, onOpenChange, categories, item, defaultCurrency = "VND" }: Props) {
  const expenseCats = categories.filter((c) => c.type === "EXPENSE");
  const isEdit = !!item;
  const [pending, startTransition] = useTransition();
  const { control, register, handleSubmit, reset, formState } = useForm<RecurringInput>({
    resolver: zodResolver(recurringSchema),
    defaultValues: defaults(item, expenseCats, defaultCurrency),
  });
  const currency = useWatch({ control, name: "currency" });
  const amount = useWatch({ control, name: "amount" });
  const cycle = useWatch({ control, name: "billingCycle" });

  useEffect(() => {
    if (open) reset(defaults(item, expenseCats, defaultCurrency));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, defaultCurrency, reset]);

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = isEdit ? await updateRecurring(item!.id, values) : await createRecurring(values);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Đã lưu");
      onOpenChange(false);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa khoản định kỳ" : "Thêm khoản định kỳ"}</DialogTitle>
          <DialogDescription>Tiền thuê nhà, Netflix, Spotify, Internet, Gym…</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Tên khoản" htmlFor="rc-name" error={formState.errors.name?.message}>
            <Input id="rc-name" placeholder="VD: Netflix, Tiền thuê nhà" {...register("name")} aria-invalid={!!formState.errors.name || undefined} />
          </Field>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Số tiền mỗi kỳ" htmlFor="rc-amount" error={formState.errors.amount?.message}>
              <Controller
                control={control}
                name="amount"
                render={({ field, fieldState }) => (
                  <MoneyInput id="rc-amount" value={field.value} onChange={field.onChange} onBlur={field.onBlur} currency={currency} invalid={!!fieldState.error} />
                )}
              />
            </Field>
            <Field label="Tiền tệ">
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VND">VND</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Chu kỳ thanh toán"
              hint={amount > 0 && cycle !== "MONTHLY" ? `≈ ${formatCurrency(monthlyEquivalent(amount, cycle), currency)} / tháng` : undefined}
            >
              <Controller
                control={control}
                name="billingCycle"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BILLING_CYCLES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {BILLING_CYCLE_LABEL[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field label="Ngày đến hạn tiếp theo" htmlFor="rc-due" error={formState.errors.nextDueDate?.message}>
              <Input id="rc-due" type="date" {...register("nextDueDate")} />
            </Field>
          </div>

          <Field label="Danh mục" error={formState.errors.categoryId?.message}>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Chọn danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCats.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field label="Ghi chú" htmlFor="rc-note" error={formState.errors.note?.message}>
            <Textarea id="rc-note" rows={2} {...register("note")} />
          </Field>

          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label htmlFor="rc-active" className="font-normal">
                  Đang hoạt động (tính vào chi phí cam kết)
                </Label>
                <Switch id="rc-active" checked={field.value} onCheckedChange={field.onChange} />
              </div>
            )}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Hủy
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm khoản định kỳ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
