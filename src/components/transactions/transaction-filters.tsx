"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addMonths } from "date-fns";
import { CalendarRange, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CategoryIcon } from "@/components/shared/category-icon";
import type { CategoryOption } from "@/components/shared/types";
import { formatMonthLabel, parseMonthParam, toMonthParam } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function TransactionFilters({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const monthParam = params.get("month");
  const isAll = monthParam === "all";
  const month = parseMonthParam(monthParam ?? undefined) ?? new Date();
  const type = params.get("type") ?? "ALL";
  const category = params.get("category") ?? "ALL";
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || v === "ALL") next.delete(k);
      else next.set(k, v);
    }
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  // Tìm kiếm ghi chú có debounce.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const t = setTimeout(() => update({ q: q.trim() || null }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const visibleCategories = categories.filter((c) => type === "ALL" || c.type === type);

  return (
    <div className={cn("flex flex-col gap-3 transition-opacity", pending && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border">
          <Button
            variant="ghost"
            size="sm"
            disabled={isAll}
            onClick={() => update({ month: toMonthParam(addMonths(month, -1)) })}
          >
            <ChevronLeft /> <span className="hidden sm:inline">Tháng trước</span>
          </Button>
          <span className="min-w-32 px-2 text-center text-sm font-medium">
            {isAll ? "Tất cả thời gian" : formatMonthLabel(month)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={isAll}
            onClick={() => update({ month: toMonthParam(addMonths(month, 1)) })}
          >
            <span className="hidden sm:inline">Tháng sau</span> <ChevronRight />
          </Button>
        </div>
        <Button
          variant={isAll ? "secondary" : "outline"}
          size="sm"
          onClick={() => update({ month: isAll ? null : "all" })}
        >
          <CalendarRange />
          {isAll ? "Về tháng hiện tại" : "Tất cả thời gian"}
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[10rem_14rem_1fr]">
        <Select
          value={type}
          onValueChange={(v) => {
            const cat = categories.find((c) => c.id === category);
            update({ type: v, category: cat && v !== "ALL" && cat.type !== v ? null : category });
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả loại</SelectItem>
            <SelectItem value="INCOME">Thu nhập</SelectItem>
            <SelectItem value="EXPENSE">Chi tiêu</SelectItem>
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={(v) => update({ category: v })}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả danh mục</SelectItem>
            {visibleCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo ghi chú…" className="px-8" />
          {q && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm"
              onClick={() => setQ("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
