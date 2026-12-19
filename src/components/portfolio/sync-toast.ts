import { toast } from "sonner";
import type { SyncResult } from "@/lib/stock-service";

/** Hiển thị kết quả đồng bộ giá; `quiet` = không báo khi không có gì thay đổi. */
export function showSyncResult(result: SyncResult, { quiet = false } = {}) {
  if (result.warnings.length > 0) {
    toast.warning(`Không cập nhật được ${result.warnings.length} mục — giữ nguyên giá cũ`, {
      description: result.warnings.slice(0, 5).join("\n"),
      duration: 8000,
    });
  }
  if (result.updated.length > 0 || result.exchangeRate !== null) {
    const parts: string[] = [];
    if (result.updated.length > 0) parts.push(`${result.updated.length} mã cổ phiếu`);
    if (result.exchangeRate !== null) parts.push(`tỷ giá 1 USD = ${result.exchangeRate.toLocaleString("vi-VN")} ₫`);
    toast.success(`Đã cập nhật giá đóng cửa: ${parts.join(", ")}`);
  } else if (!quiet && result.warnings.length === 0) {
    toast.info("Không có mã nào cần cập nhật giá tự động.");
  }
}
