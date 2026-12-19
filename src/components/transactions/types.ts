import type { CategoryOption } from "@/components/shared/types";

export type TransactionRow = {
  id: string;
  type: string;
  amount: number;
  currency: string;
  date: string; // ISO
  note: string | null;
  categoryId: string;
  recurringId: string | null;
  category: CategoryOption;
};
