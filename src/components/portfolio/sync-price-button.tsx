"use client";

import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { refreshPrices } from "@/actions/portfolio.actions";
import { cn } from "@/lib/utils";
import { showSyncResult } from "./sync-toast";

export function SyncPriceButton({ label = "Cập nhật giá ngay", size = "sm" }: { label?: string; size?: "sm" | "default" | "xs" }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await refreshPrices();
          if (!res.ok) toast.error(res.error);
          else showSyncResult(res.data);
        })
      }
    >
      <RefreshCw className={cn(pending && "animate-spin")} />
      {pending ? "Đang cập nhật…" : label}
    </Button>
  );
}
