"use client";

import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { MoneyInput } from "@/components/shared/money-input";
import { syncExchangeRateNow, updateSettings } from "@/actions/settings.actions";
import { settingsSchema, type SettingsInput } from "@/lib/validations";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function CurrencySettingsForm({ initial, rateSyncedAt }: { initial: SettingsInput; rateSyncedAt: string | null }) {
  const [pending, startTransition] = useTransition();
  const [syncing, startSync] = useTransition();
  const { control, handleSubmit, setValue, reset, formState } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: initial,
  });
  const auto = useWatch({ control, name: "autoSyncExchangeRate" });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = await updateSettings(values);
      if (res.ok) {
        toast.success(res.message);
        reset(values);
      } else toast.error(res.error);
    }),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field label="Đồng tiền hiển thị chính" hint="Dùng để quy đổi tổng trên Tổng quan và Danh mục cổ phiếu.">
        <Controller
          control={control}
          name="baseCurrency"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="VND">VND — Việt Nam Đồng (₫)</SelectItem>
                <SelectItem value="USD">USD — Đô la Mỹ ($)</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </Field>

      <Controller
        control={control}
        name="autoSyncExchangeRate"
        render={({ field }) => (
          <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2 sm:max-w-lg">
            <div>
              <Label htmlFor="auto-rate">Tự động cập nhật tỷ giá mỗi ngày</Label>
              <p className="text-xs text-muted-foreground">Lấy tỷ giá USDVND=X từ Yahoo Finance. Tắt để nhập tỷ giá cố định.</p>
            </div>
            <Switch id="auto-rate" checked={field.value} onCheckedChange={field.onChange} />
          </div>
        )}
      />

      <Field
        label="Tỷ giá: 1 USD = ? VND"
        error={formState.errors.usdToVndRate?.message}
        hint={auto ? `Sẽ được ghi đè khi đồng bộ tự động${rateSyncedAt ? ` · Lần cuối: ${formatDateTime(new Date(rateSyncedAt))}` : ""}` : "Tỷ giá cố định do bạn nhập."}
        className="sm:max-w-lg"
      >
        <div className="flex gap-2">
          <div className="flex-1">
            <Controller
              control={control}
              name="usdToVndRate"
              render={({ field, fieldState }) => (
                <MoneyInput value={field.value} onChange={field.onChange} currency="VND" decimals={0} showPreview={false} invalid={!!fieldState.error} />
              )}
            />
          </div>
          {auto && (
            <Button
              type="button"
              variant="outline"
              disabled={syncing}
              onClick={() =>
                startSync(async () => {
                  const res = await syncExchangeRateNow();
                  if (!res.ok) return void toast.error(res.error);
                  toast.success(res.message);
                  setValue("usdToVndRate", res.data.rate);
                  reset({ ...initial, ...{ usdToVndRate: res.data.rate } }, { keepValues: true });
                })
              }
            >
              <RefreshCw className={cn(syncing && "animate-spin")} />
              Cập nhật ngay
            </Button>
          )}
        </div>
      </Field>

      <Button type="submit" disabled={pending || !formState.isDirty}>
        {pending ? "Đang lưu…" : "Lưu cài đặt"}
      </Button>
    </form>
  );
}
