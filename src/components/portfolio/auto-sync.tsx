"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { SyncResult } from "@/lib/stock-service";
import { showSyncResult } from "./sync-toast";

let inflight: Promise<SyncResult | null> | null = null;

/** Kiểm tra cache giá theo ngày khi mở trang (không chặn tải trang). Chỉ gọi API cho mã chưa cập nhật hôm nay. */
export function AutoSync() {
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    inflight ??= fetch("/api/stocks/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force: false }),
    })
      .then((r) => (r.ok ? (r.json() as Promise<SyncResult>) : null))
      .catch(() => null)
      .finally(() => {
        setTimeout(() => (inflight = null), 1000);
      });
    inflight.then((result) => {
      if (cancelled || !result) return;
      if (result.checked > 0 || result.exchangeRate !== null) showSyncResult(result, { quiet: true });
      if (result.updated.length > 0 || result.exchangeRate !== null) router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [router]);
  return null;
}
