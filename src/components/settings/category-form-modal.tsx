"use client";

import { useEffect, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field } from "@/components/shared/field";
import { CATEGORY_ICON_NAMES, CATEGORY_ICONS, CategoryIcon } from "@/components/shared/category-icon";
import type { CategoryOption } from "@/components/shared/types";
import { createCategory, updateCategory } from "@/actions/category.actions";
import { categorySchema, type CategoryInput, type TxType } from "@/lib/validations";
import { cn } from "@/lib/utils";

const PRESET_COLORS = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#64748b"];

export function CategoryFormModal({
  open,
  onOpenChange,
  category,
  defaultType = "EXPENSE",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  category?: CategoryOption | null;
  defaultType?: TxType;
}) {
  const isEdit = !!category;
  const [pending, startTransition] = useTransition();
  const initial = (): CategoryInput =>
    category
      ? { name: category.name, type: category.type as TxType, icon: category.icon, color: category.color }
      : { name: "", type: defaultType, icon: "Tag", color: "#3b82f6" };
  const { control, register, handleSubmit, reset, setValue, formState } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: initial(),
  });
  const [icon, color, type, name] = useWatch({ control, name: ["icon", "color", "type", "name"] });

  useEffect(() => {
    if (open) reset(initial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category, defaultType]);

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = isEdit ? await updateCategory(category!.id, values) : await createCategory(values);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message);
      onOpenChange(false);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa danh mục" : "Thêm danh mục"}</DialogTitle>
          <DialogDescription>Chọn tên, biểu tượng và màu sắc cho danh mục.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {!isEdit && (
            <Tabs value={type} onValueChange={(v) => setValue("type", v as TxType)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="EXPENSE">Chi tiêu</TabsTrigger>
                <TabsTrigger value="INCOME">Thu nhập</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <Field label="Tên danh mục" htmlFor="cat-name" error={formState.errors.name?.message}>
            <div className="flex items-center gap-2">
              <CategoryIcon icon={icon} color={color} />
              <Input id="cat-name" placeholder="VD: Học tập, Thú cưng" {...register("name")} aria-invalid={!!formState.errors.name || undefined} />
            </div>
          </Field>
          <Field label="Biểu tượng">
            <div className="grid max-h-40 grid-cols-8 gap-1 overflow-y-auto rounded-lg border p-2">
              {CATEGORY_ICON_NAMES.map((n) => {
                const Icon = CATEGORY_ICONS[n];
                return (
                  <button
                    key={n}
                    type="button"
                    aria-label={n}
                    aria-pressed={icon === n}
                    onClick={() => setValue("icon", n, { shouldDirty: true })}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted",
                      icon === n && "bg-muted text-foreground ring-2 ring-ring",
                    )}
                  >
                    <Icon className="size-4" />
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="Màu sắc" error={formState.errors.color?.message}>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Màu ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setValue("color", c, { shouldDirty: true })}
                  className={cn("size-6 rounded-full ring-offset-2 ring-offset-background", color === c && "ring-2 ring-ring")}
                  style={{ background: c }}
                />
              ))}
              <Controller
                control={control}
                name="color"
                render={({ field }) => (
                  <input
                    type="color"
                    aria-label="Chọn màu tùy chỉnh"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border bg-transparent"
                  />
                )}
              />
            </div>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Hủy
            </Button>
            <Button type="submit" disabled={pending || !name}>
              {pending ? "Đang lưu…" : isEdit ? "Lưu thay đổi" : "Thêm danh mục"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
