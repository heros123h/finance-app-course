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
import { createHolding, updateHolding } from "@/actions/portfolio.actions";
import { holdingSchema, normalizeTicker, suggestCurrencyForTicker, type Currency, type HoldingInput } from "@/lib/validations";
import type { HoldingLike } from "@/lib/portfolio-calc";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; holding?: HoldingLike | null };

function defaults(h: HoldingLike | null | undefined): HoldingInput {
  if (h) {
    return {
      ticker: h.ticker,
      shares: h.shares,
      averageCost: h.averageCost ?? undefined,
      currency: h.currency as Currency,
      isManualPrice: h.isManualPrice,
      manualPrice: h.isManualPrice ? (h.latestClosePrice ?? undefined) : undefined,
      note: h.note ?? "",
    };
  }
  return {
    ticker: "",
    shares: undefined as unknown as number,
    averageCost: undefined,
    currency: "USD",
    isManualPrice: false,
    manualPrice: undefined,
    note: "",
  };
}

export function HoldingFormModal({ open, onOpenChange, holding }: Props) {
  const isEdit = !!holding;
  const [pending, startTransition] = useTransition();
  const { control, register, handleSubmit, reset, setValue, getFieldState, formState } = useForm<HoldingInput>({
    resolver: zodResolver(holdingSchema),
    defaultValues: defaults(holding),
  });
  const currency = useWatch({ control, name: "currency" });
  const isManual = useWatch({ control, name: "isManualPrice" });

  useEffect(() => {
    if (open) reset(defaults(holding));
  }, [open, holding, reset]);

  const tickerField = register("ticker", {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = normalizeTicker(e.target.value);
      // Gợi ý tiền tệ theo hậu tố .VN, trừ khi người dùng đã tự chọn tiền tệ.
      if (!getFieldState("currency").isDirty) setValue("currency", suggestCurrencyForTicker(v));
    },
    setValueAs: (v: string) => normalizeTicker(v ?? ""),
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = isEdit ? await updateHolding(holding!.id, values) : await createHolding(values);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Đã lưu");
      if (res.data.warning) {
        toast.warning("Chưa lấy được giá tự động", {
          description: `${res.data.warning}. Bạn có thể bật “Tự nhập giá thủ công” cho mã này.`,
          duration: 8000,
        });
      }
      onOpenChange(false);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Sửa ${holding?.ticker}` : "Thêm mã cổ phiếu"}</DialogTitle>
          <DialogDescription>Giá đóng cửa được cập nhật tự động mỗi ngày từ Yahoo Finance.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Mã cổ phiếu (Ticker)" htmlFor="h-ticker" error={formState.errors.ticker?.message}>
            <Input
              id="h-ticker"
              autoComplete="off"
              className="uppercase placeholder:normal-case"
              placeholder="VD: AAPL, NVDA hoặc mã VN thêm .VN như FPT.VN, VCB.VN"
              aria-invalid={!!formState.errors.ticker || undefined}
              {...tickerField}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Số lượng cổ phiếu" htmlFor="h-shares" error={formState.errors.shares?.message}>
              <Input
                id="h-shares"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                placeholder="VD: 10 hoặc 0.5"
                aria-invalid={!!formState.errors.shares || undefined}
                {...register("shares", { valueAsNumber: true })}
              />
            </Field>
            <Field label="Tiền tệ" hint="Tự gợi ý VND cho mã .VN">
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="VND">VND</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          <Field label="Giá vốn trung bình / CP (không bắt buộc)" htmlFor="h-cost" error={formState.errors.averageCost?.message}>
            <Controller
              control={control}
              name="averageCost"
              render={({ field }) => (
                <MoneyInput id="h-cost" value={field.value} onChange={field.onChange} onBlur={field.onBlur} currency={currency} decimals={currency === "USD" ? 4 : 2} showPreview={false} />
              )}
            />
          </Field>

          <Controller
            control={control}
            name="isManualPrice"
            render={({ field }) => (
              <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2">
                <div>
                  <Label htmlFor="h-manual">Tự nhập giá thủ công</Label>
                  <p className="text-xs text-muted-foreground">Dùng khi mã không có trên Yahoo Finance — bỏ qua đồng bộ tự động.</p>
                </div>
                <Switch id="h-manual" checked={field.value} onCheckedChange={field.onChange} />
              </div>
            )}
          />

          {isManual && (
            <Field label="Giá hiện tại / CP" htmlFor="h-price" error={formState.errors.manualPrice?.message}>
              <Controller
                control={control}
                name="manualPrice"
                render={({ field, fieldState }) => (
                  <MoneyInput id="h-price" value={field.value} onChange={field.onChange} onBlur={field.onBlur} currency={currency} decimals={currency === "USD" ? 4 : 2} showPreview={false} invalid={!!fieldState.error} />
                )}
              />
            </Field>
          )}

          <Field label="Ghi chú" htmlFor="h-note">
            <Textarea id="h-note" rows={2} {...register("note")} />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Hủy
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (isManual ? "Đang lưu…" : "Đang lưu & lấy giá…") : isEdit ? "Lưu thay đổi" : "Thêm mã"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
