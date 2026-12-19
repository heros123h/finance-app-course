"use client";

import { useEffect, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field } from "@/components/shared/field";
import { MoneyInput } from "@/components/shared/money-input";
import { CategoryIcon } from "@/components/shared/category-icon";
import type { CategoryOption } from "@/components/shared/types";
import { createTransaction, updateTransaction } from "@/actions/transaction.actions";
import { transactionSchema, type Currency, type TransactionInput, type TxType } from "@/lib/validations";
import { toDateInput } from "@/lib/dates";
import type { TransactionRow } from "./types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  transaction?: TransactionRow | null;
  defaultCurrency?: Currency;
};

function defaults(tx: TransactionRow | null | undefined, currency: Currency): TransactionInput {
  if (tx) {
    return {
      type: tx.type as TxType,
      amount: tx.amount,
      currency: tx.currency as Currency,
      date: toDateInput(new Date(tx.date)),
      categoryId: tx.categoryId,
      note: tx.note ?? "",
    };
  }
  return { type: "EXPENSE", amount: undefined as unknown as number, currency, date: toDateInput(new Date()), categoryId: "", note: "" };
}

export function TransactionFormModal({ open, onOpenChange, categories, transaction, defaultCurrency = "VND" }: Props) {
  const isEdit = !!transaction;
  const [pending, startTransition] = useTransition();
  const form = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: defaults(transaction, defaultCurrency),
  });
  const { control, register, handleSubmit, reset, setValue, formState } = form;
  const type = useWatch({ control, name: "type" });
  const currency = useWatch({ control, name: "currency" });
  const filtered = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (open) reset(defaults(transaction, defaultCurrency));
  }, [open, transaction, defaultCurrency, reset]);

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const res = isEdit ? await updateTransaction(transaction!.id, values) : await createTransaction(values);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "Đã lưu");
      onOpenChange(false);
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa giao dịch" : "Thêm giao dịch"}</DialogTitle>
          <DialogDescription>Ghi chép nhanh một khoản thu nhập hoặc chi tiêu.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Tabs
            value={type}
            onValueChange={(v) => {
              setValue("type", v as TxType);
              const current = categories.find((c) => c.id === form.getValues("categoryId"));
              if (current && current.type !== v) setValue("categoryId", "");
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="EXPENSE">Chi tiêu</TabsTrigger>
              <TabsTrigger value="INCOME">Thu nhập</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Số tiền" htmlFor="tx-amount" error={formState.errors.amount?.message}>
              <Controller
                control={control}
                name="amount"
                render={({ field, fieldState }) => (
                  <MoneyInput
                    id="tx-amount"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    currency={currency}
                    invalid={!!fieldState.error}
                  />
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
            <Field label="Danh mục" error={formState.errors.categoryId?.message}>
              <Controller
                control={control}
                name="categoryId"
                render={({ field, fieldState }) => (
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" aria-invalid={!!fieldState.error || undefined}>
                      <SelectValue placeholder="Chọn danh mục" />
                    </SelectTrigger>
                    <SelectContent>
                      {filtered.map((c) => (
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
            <Field label="Ngày" htmlFor="tx-date" error={formState.errors.date?.message}>
              <Input id="tx-date" type="date" {...register("date")} aria-invalid={!!formState.errors.date || undefined} />
            </Field>
          </div>

          <Field label="Ghi chú" htmlFor="tx-note" error={formState.errors.note?.message}>
            <Textarea id="tx-note" rows={2} placeholder="VD: Ăn trưa với đồng nghiệp" {...register("note")} />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Hủy
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm giao dịch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
