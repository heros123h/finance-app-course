import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export type ActionResult<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; error: string };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: unknown, fallback = "Đã xảy ra lỗi, vui lòng thử lại."): { ok: false; error: string } {
  if (error instanceof ZodError) return { ok: false, error: error.issues[0]?.message ?? fallback };
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { ok: false, error: "Dữ liệu đã tồn tại (trùng lặp)." };
    if (error.code === "P2003") return { ok: false, error: "Không thể xóa vì dữ liệu đang được sử dụng." };
    if (error.code === "P2025") return { ok: false, error: "Không tìm thấy dữ liệu." };
  }
  if (error instanceof Error && error.message) return { ok: false, error: error.message };
  return { ok: false, error: fallback };
}
