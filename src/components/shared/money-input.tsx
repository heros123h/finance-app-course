"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { formatCurrency, numberToVietnameseWords } from "@/lib/currency";
import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  currency: "VND" | "USD" | string;
  /** Số chữ số thập phân cho phép (mặc định VND: 0, USD: 2). */
  decimals?: number;
  placeholder?: string;
  showPreview?: boolean;
  invalid?: boolean;
  className?: string;
  onBlur?: () => void;
};

function toText(value: number | undefined, isVnd: boolean, decimals: number) {
  if (value === undefined || Number.isNaN(value)) return "";
  return value.toLocaleString(isVnd ? "vi-VN" : "en-US", { maximumFractionDigits: decimals });
}

/** Chuẩn hóa chuỗi người dùng gõ → { text hiển thị, giá trị số }. */
function parseText(raw: string, isVnd: boolean, decimals: number): { text: string; value: number | undefined } {
  const groupSep = isVnd ? "." : ",";
  const decSep = isVnd ? "," : ".";
  // Bỏ ký tự phân cách hàng nghìn và mọi ký tự không phải số / dấu thập phân.
  const allowed = isVnd ? /[^0-9,]/g : /[^0-9.]/g;
  const cleaned = raw.split(groupSep).join("").replace(allowed, "");
  const [rawInt, ...rest] = cleaned.split(decSep);
  let intPart = rawInt;
  let decPart = rest.join("");
  if (decimals === 0) decPart = "";
  decPart = decPart.slice(0, decimals);
  intPart = intPart.replace(/^0+(?=\d)/, "");
  const hasDec = decimals > 0 && cleaned.includes(decSep);
  if (!intPart && !hasDec) return { text: "", value: undefined };
  const grouped = (intPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  const text = hasDec ? `${grouped}${decSep}${decPart}` : grouped;
  const value = Number(`${intPart || "0"}.${decPart || "0"}`);
  return { text, value: Number.isFinite(value) ? value : undefined };
}

/** Ô nhập tiền có phân cách hàng nghìn và preview số tiền (bằng chữ với VND). */
export function MoneyInput({
  id,
  value,
  onChange,
  currency,
  decimals,
  placeholder,
  showPreview = true,
  invalid,
  className,
  onBlur,
}: Props) {
  const isVnd = currency !== "USD";
  const dec = decimals ?? (isVnd ? 0 : 2);
  const [text, setText] = useState(() => toText(value, isVnd, dec));

  // Đồng bộ khi giá trị thay đổi từ bên ngoài (reset form, đổi tiền tệ...) — điều chỉnh state ngay trong render.
  const [prev, setPrev] = useState({ value, isVnd, dec });
  if (prev.value !== value || prev.isVnd !== isVnd || prev.dec !== dec) {
    setPrev({ value, isVnd, dec });
    if (parseText(text, isVnd, dec).value !== value) setText(toText(value, isVnd, dec));
  }

  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder ?? (isVnd ? "VD: 150.000" : "VD: 12.99")}
          value={text}
          aria-invalid={invalid || undefined}
          onBlur={onBlur}
          onChange={(e) => {
            const next = parseText(e.target.value, isVnd, dec);
            setText(next.text);
            onChange(next.value);
          }}
          className={cn("pr-12 tabular-nums", className)}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
          {isVnd ? "₫" : "USD"}
        </span>
      </div>
      {showPreview && value !== undefined && value > 0 && (
        <p className="text-xs text-muted-foreground">
          {formatCurrency(value, isVnd ? "VND" : "USD")}
          {isVnd && value >= 1000 && <> · {numberToVietnameseWords(value)} đồng</>}
        </p>
      )}
    </div>
  );
}
