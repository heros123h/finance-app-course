"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoldingFormModal } from "./holding-form-modal";

export function AddHoldingButton({ label = "Thêm mã cổ phiếu" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        {label}
      </Button>
      <HoldingFormModal open={open} onOpenChange={setOpen} />
    </>
  );
}
