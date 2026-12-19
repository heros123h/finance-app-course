"use client";

import { useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recordPayment } from "@/actions/subscription.actions";

export function RecordPaymentButton({
  id,
  label = "Đã thanh toán kỳ này",
  size = "sm",
  disabled,
}: {
  id: string;
  label?: string;
  size?: "sm" | "xs" | "default";
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size={size}
      variant="outline"
      disabled={pending || disabled}
      onClick={() =>
        startTransition(async () => {
          const res = await recordPayment(id);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
        })
      }
    >
      <CheckCircle2 />
      {pending ? "Đang ghi nhận…" : label}
    </Button>
  );
}
