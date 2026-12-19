"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CategoryOption } from "@/components/shared/types";
import type { Currency } from "@/lib/validations";
import { TransactionFormModal } from "./transaction-form-modal";

export function AddTransactionButton({
  categories,
  defaultCurrency,
  label = "Thêm giao dịch",
  variant = "default",
}: {
  categories: CategoryOption[];
  defaultCurrency?: Currency;
  label?: string;
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} variant={variant}>
        <Plus />
        {label}
      </Button>
      <TransactionFormModal open={open} onOpenChange={setOpen} categories={categories} defaultCurrency={defaultCurrency} />
    </>
  );
}
