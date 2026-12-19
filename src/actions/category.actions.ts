"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { categorySchema, type CategoryInput } from "@/lib/validations";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export async function createCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  try {
    const data = categorySchema.parse(input);
    const exists = await prisma.category.findUnique({ where: { name_type: { name: data.name, type: data.type } } });
    if (exists) return { ok: false, error: "Danh mục này đã tồn tại." };
    const created = await prisma.category.create({ data });
    revalidatePath("/", "layout");
    return ok({ id: created.id }, "Đã thêm danh mục");
  } catch (e) {
    return fail(e);
  }
}

export async function updateCategory(id: string, input: CategoryInput): Promise<ActionResult> {
  try {
    const data = categorySchema.parse(input);
    const current = await prisma.category.findUnique({ where: { id } });
    if (!current) return { ok: false, error: "Không tìm thấy danh mục." };
    // Không cho đổi loại (thu/chi) để tránh làm sai lệch giao dịch đã gắn.
    const conflict = await prisma.category.findFirst({
      where: { name: data.name, type: current.type, NOT: { id } },
    });
    if (conflict) return { ok: false, error: "Tên danh mục đã tồn tại." };
    await prisma.category.update({
      where: { id },
      data: { name: data.name, icon: data.icon, color: data.color },
    });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã cập nhật danh mục");
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const cat = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true, recurrings: true } } },
    });
    if (!cat) return { ok: false, error: "Không tìm thấy danh mục." };
    if (cat.isSystem) return { ok: false, error: "Không thể xóa danh mục mặc định của hệ thống." };
    if (cat._count.transactions > 0 || cat._count.recurrings > 0) {
      return {
        ok: false,
        error: `Không thể xóa: danh mục đang có ${cat._count.transactions} giao dịch và ${cat._count.recurrings} khoản định kỳ.`,
      };
    }
    await prisma.category.delete({ where: { id } });
    revalidatePath("/", "layout");
    return ok(undefined, "Đã xóa danh mục");
  } catch (e) {
    return fail(e);
  }
}
