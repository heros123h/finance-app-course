import { z } from "zod";
import { isValid, parse } from "date-fns";

export const CURRENCIES = ["VND", "USD"] as const;
export const TX_TYPES = ["INCOME", "EXPENSE"] as const;
export const BILLING_CYCLES = ["MONTHLY", "QUARTERLY", "YEARLY"] as const;

export type Currency = (typeof CURRENCIES)[number];
export type TxType = (typeof TX_TYPES)[number];
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const TX_TYPE_LABEL: Record<TxType, string> = { INCOME: "Thu nhập", EXPENSE: "Chi tiêu" };
export const BILLING_CYCLE_LABEL: Record<BillingCycle, string> = {
  MONTHLY: "Hàng tháng",
  QUARTERLY: "Hàng quý",
  YEARLY: "Hàng năm",
};

/** Ngày dạng "yyyy-MM-dd" (giá trị của <input type="date">). */
export const dateString = z
  .string({ error: "Vui lòng chọn ngày" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ")
  .refine((s) => isValid(parse(s, "yyyy-MM-dd", new Date())), "Ngày không hợp lệ");

const positiveAmount = z
  .number({ error: "Vui lòng nhập số tiền" })
  .positive("Số tiền phải lớn hơn 0")
  .max(1e15, "Số tiền quá lớn");

const optionalNote = z.string().trim().max(500, "Tối đa 500 ký tự").optional();

export const transactionSchema = z.object({
  type: z.enum(TX_TYPES),
  amount: positiveAmount,
  currency: z.enum(CURRENCIES),
  date: dateString,
  categoryId: z.string({ error: "Vui lòng chọn danh mục" }).min(1, "Vui lòng chọn danh mục"),
  note: optionalNote,
});
export type TransactionInput = z.infer<typeof transactionSchema>;

export const recurringSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên khoản").max(100, "Tối đa 100 ký tự"),
  amount: positiveAmount,
  currency: z.enum(CURRENCIES),
  billingCycle: z.enum(BILLING_CYCLES),
  nextDueDate: dateString,
  isActive: z.boolean(),
  categoryId: z.string({ error: "Vui lòng chọn danh mục" }).min(1, "Vui lòng chọn danh mục"),
  note: optionalNote,
});
export type RecurringInput = z.infer<typeof recurringSchema>;

export const holdingSchema = z
  .object({
    ticker: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập mã cổ phiếu")
      .max(20, "Mã quá dài")
      .regex(/^[A-Za-z0-9.\-=^]+$/, "Mã chỉ gồm chữ, số và . - = ^"),
    shares: z.number({ error: "Vui lòng nhập số lượng" }).positive("Số lượng phải lớn hơn 0"),
    averageCost: z.number().positive("Giá vốn phải lớn hơn 0").optional(),
    currency: z.enum(CURRENCIES),
    isManualPrice: z.boolean(),
    manualPrice: z.number().positive("Giá phải lớn hơn 0").optional(),
    note: optionalNote,
  })
  .refine((v) => !v.isManualPrice || v.manualPrice !== undefined, {
    message: "Vui lòng nhập giá hiện tại khi tự nhập giá thủ công",
    path: ["manualPrice"],
  });
export type HoldingInput = z.infer<typeof holdingSchema>;

export const normalizeTicker = (t: string) => t.trim().toUpperCase();
export const suggestCurrencyForTicker = (t: string): Currency =>
  normalizeTicker(t).endsWith(".VN") ? "VND" : "USD";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên danh mục").max(50, "Tối đa 50 ký tự"),
  type: z.enum(TX_TYPES),
  icon: z.string().min(1, "Vui lòng chọn icon"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Mã màu không hợp lệ"),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const settingsSchema = z.object({
  baseCurrency: z.enum(CURRENCIES),
  usdToVndRate: z.number({ error: "Vui lòng nhập tỷ giá" }).positive("Tỷ giá phải lớn hơn 0"),
  autoSyncExchangeRate: z.boolean(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

/** Chuyển "yyyy-MM-dd" thành Date theo giờ địa phương (00:00). */
export const parseDateString = (s: string) => parse(s, "yyyy-MM-dd", new Date());
