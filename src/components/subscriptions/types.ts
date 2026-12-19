import type { CategoryOption } from "@/components/shared/types";

export type RecurringRow = {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: string;
  nextDueDate: string; // ISO
  isActive: boolean;
  note: string | null;
  categoryId: string;
  category: CategoryOption;
};
