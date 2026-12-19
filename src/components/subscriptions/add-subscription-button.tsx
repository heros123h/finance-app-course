"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CategoryOption } from "@/components/shared/types";
import type { Currency } from "@/lib/validations";
import { SubscriptionFormModal } from "./subscription-form-modal";

export function AddSubscriptionButton({
  categories,
  defaultCurrency,
  label = "Thêm khoản định kỳ",
}: {
  categories: CategoryOption[];
  defaultCurrency?: Currency;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        {label}
      </Button>
      <SubscriptionFormModal open={open} onOpenChange={setOpen} categories={categories} defaultCurrency={defaultCurrency} />
    </>
  );
}
