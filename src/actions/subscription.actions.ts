"use server";

import { revalidatePath } from "next/cache";
import { addMonths, addYears } from "date-fns";
import { prisma } from "@/lib/prisma";
import { parseDateString, recurringSchema, type BillingCycle, type RecurringInput } from "@/lib/validations";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { formatDate } from "@/lib/dates";

function nextCycleDate(date: Date, cycle: BillingCycle | string): Date {
  if (cycle === "QUARTERLY") return addMonths(date, 3);
  if (cycle === "YEARLY") return addYears(date, 1);
  return addMonths(date, 1);
}

async function toData(input: RecurringInput) {
  const data = recurringSchema.parse(input);
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new Error("Danh mục không tồn tại.");
  if (category.type !== "EXPENSE") throw new Error("Khoản định kỳ phải thuộc danh mục chi tiêu.");
  return {
    name: data.name,
    amount: data.amount,
    currency: data.currency,
    billingCycle: data.billingCycle,
    nextDueDate: parseDateString(data.nextDueDate),
    isActive: data.isActive,
    categoryId: data.categoryId,
    note: data.note ? data.note : null,
  };
}

export async function createRecurring(input: RecurringInput): Promise<ActionResult<{ id: string }>> {
  try {
    const created = await prisma.recurringExpense.create({ data: await toData(input) });
    revalidatePath("/", "layout");
    return ok({ id: created.id }, "Đã thêm khoản định kỳ");
  } catch (e) {
    return fail(e);
  }
}

export async function updateRecurring(id: string, input: RecurringInput): Promise<ActionResult> {
  try {
    await prisma.recurringExpense.update({ where: { id }, data: await toData(input) });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã cập nhật khoản định kỳ");
  } catch (e) {
    return fail(e);
  }
}

export async function toggleRecurringActive(id: string, isActive: boolean): Promise<ActionResult> {
  try {
    await prisma.recurringExpense.update({ where: { id }, data: { isActive } });
    revalidatePath("/", "layout");
    return ok(undefined, isActive ? "Đã kích hoạt lại khoản định kỳ" : "Đã tạm dừng khoản định kỳ");
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRecurring(id: string): Promise<ActionResult> {
  try {
    // Giao dịch đã ghi nhận vẫn được giữ lại (recurringId chỉ là tham chiếu mềm).
    await prisma.recurringExpense.delete({ where: { id } });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã xóa khoản định kỳ");
  } catch (e) {
    return fail(e);
  }
}

/** 1-Click: tạo giao dịch chi tiêu và dời kỳ hạn sang chu kỳ tiếp theo, trong cùng một transaction. */
export async function recordPayment(id: string): Promise<ActionResult<{ nextDueDate: string }>> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.recurringExpense.findUnique({ where: { id } });
      if (!item) throw new Error("Không tìm thấy khoản định kỳ.");
      await tx.transaction.create({
        data: {
          type: "EXPENSE",
          amount: item.amount,
          currency: item.currency,
          categoryId: item.categoryId,
          date: new Date(),
          recurringId: item.id,
          note: "Thanh toán định kỳ: " + item.name,
        },
      });
      return tx.recurringExpense.update({
        where: { id },
        data: { nextDueDate: nextCycleDate(item.nextDueDate, item.billingCycle) },
      });
    });
    revalidatePath("/", "layout");
    return ok(
      { nextDueDate: updated.nextDueDate.toISOString() },
      `Đã ghi nhận thanh toán. Kỳ tiếp theo: ${formatDate(updated.nextDueDate)}`,
    );
  } catch (e) {
    return fail(e);
  }
}
