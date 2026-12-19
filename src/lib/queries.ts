import "server-only";
import { prisma } from "./prisma";
import type { CategoryOption } from "@/components/shared/types";
import type { TransactionRow } from "@/components/transactions/types";
import type { RecurringRow } from "@/components/subscriptions/types";
import type { Prisma } from "@prisma/client";

export async function getCategories(): Promise<CategoryOption[]> {
  return prisma.category.findMany({
    select: { id: true, name: true, type: true, icon: true, color: true },
    orderBy: [{ type: "desc" }, { isSystem: "desc" }, { createdAt: "asc" }],
  });
}

type TxWithCategory = Prisma.TransactionGetPayload<{ include: { category: true } }>;

export function serializeTransaction(tx: TxWithCategory): TransactionRow {
  return {
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    currency: tx.currency,
    date: tx.date.toISOString(),
    note: tx.note,
    categoryId: tx.categoryId,
    recurringId: tx.recurringId,
    category: {
      id: tx.category.id,
      name: tx.category.name,
      type: tx.category.type,
      icon: tx.category.icon,
      color: tx.category.color,
    },
  };
}

type RecurringWithCategory = Prisma.RecurringExpenseGetPayload<{ include: { category: true } }>;

export function serializeRecurring(r: RecurringWithCategory): RecurringRow {
  return {
    id: r.id,
    name: r.name,
    amount: r.amount,
    currency: r.currency,
    billingCycle: r.billingCycle,
    nextDueDate: r.nextDueDate.toISOString(),
    isActive: r.isActive,
    note: r.note,
    categoryId: r.categoryId,
    category: { id: r.category.id, name: r.category.name, type: r.category.type, icon: r.category.icon, color: r.category.color },
  };
}
