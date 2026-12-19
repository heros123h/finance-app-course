"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseDateString, transactionSchema, type TransactionInput } from "@/lib/validations";
import { fail, ok, type ActionResult } from "@/lib/action-result";

async function toData(input: TransactionInput) {
  const data = transactionSchema.parse(input);
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new Error("Danh mục không tồn tại.");
  if (category.type !== data.type) throw new Error("Danh mục không khớp với loại giao dịch.");
  return {
    type: data.type,
    amount: data.amount,
    currency: data.currency,
    date: parseDateString(data.date),
    categoryId: data.categoryId,
    note: data.note ? data.note : null,
  };
}

export async function createTransaction(input: TransactionInput): Promise<ActionResult<{ id: string }>> {
  try {
    const created = await prisma.transaction.create({ data: await toData(input) });
    revalidatePath("/", "layout");
    return ok({ id: created.id }, "Đã thêm giao dịch");
  } catch (e) {
    return fail(e);
  }
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<ActionResult> {
  try {
    await prisma.transaction.update({ where: { id }, data: await toData(input) });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã cập nhật giao dịch");
  } catch (e) {
    return fail(e);
  }
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  try {
    await prisma.transaction.delete({ where: { id } });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã xóa giao dịch");
  } catch (e) {
    return fail(e);
  }
}
