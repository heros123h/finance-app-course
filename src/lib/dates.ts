import { addDays, differenceInCalendarDays, format, isValid, parse, startOfDay } from "date-fns";
import { vi } from "date-fns/locale";

export const toDateInput = (d: Date) => format(d, "yyyy-MM-dd");
export const formatDate = (d: Date) => format(d, "dd/MM/yyyy");
export const formatDateTime = (d: Date) => format(d, "dd/MM/yyyy HH:mm");
export const formatMonthLabel = (d: Date) => format(d, "'Tháng' M/yyyy", { locale: vi });
export const formatShortMonth = (d: Date) => format(d, "'T'M/yy");

/** Parse "yyyy-MM" → Date (ngày 1 của tháng) hoặc null. */
export function parseMonthParam(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}$/.test(s)) return null;
  const d = parse(s, "yyyy-MM", new Date());
  return isValid(d) ? d : null;
}
export const toMonthParam = (d: Date) => format(d, "yyyy-MM");

export type DueStatus = "overdue" | "today" | "soon" | "later";

/** Trạng thái đến hạn so với hôm nay (giờ địa phương). */
export function getDueStatus(due: Date, now = new Date()): { status: DueStatus; days: number } {
  const days = differenceInCalendarDays(startOfDay(due), startOfDay(now));
  if (days < 0) return { status: "overdue", days };
  if (days === 0) return { status: "today", days };
  if (days <= 7) return { status: "soon", days };
  return { status: "later", days };
}

export function dueLabel({ status, days }: { status: DueStatus; days: number }) {
  if (status === "overdue") return `Quá hạn ${-days} ngày`;
  if (status === "today") return "Đến hạn hôm nay";
  return `Còn ${days} ngày`;
}

/** Mốc cuối (exclusive) của "7 ngày tới" tính từ hôm nay. */
export const upcomingWindowEnd = (now = new Date()) => addDays(startOfDay(now), 8);
