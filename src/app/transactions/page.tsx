import { connection } from "next/server";
import { endOfMonth, startOfMonth } from "date-fns";
import { Receipt } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { SummaryBar } from "@/components/transactions/summary-bar";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { getCategories, serializeTransaction } from "@/lib/queries";
import { convert } from "@/lib/currency";
import { parseMonthParam } from "@/lib/dates";

export const metadata = { title: "Thu nhập & Chi tiêu · Tài chính cá nhân" };

export default async function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  await connection();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const monthParam = get("month");
  const type = get("type");
  const categoryId = get("category");
  const q = get("q")?.trim();

  const where: Prisma.TransactionWhereInput = {};
  if (monthParam !== "all") {
    const month = parseMonthParam(monthParam) ?? new Date();
    where.date = { gte: startOfMonth(month), lte: endOfMonth(month) };
  }
  if (type === "INCOME" || type === "EXPENSE") where.type = type;
  if (categoryId) where.categoryId = categoryId;
  // SQLite LIKE chỉ không phân biệt hoa/thường với ASCII → lọc ghi chú phía server bằng JS để hỗ trợ tiếng Việt.
  if (q) where.note = { not: null };

  const [allTransactions, categories, settings] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    getCategories(),
    getSettings(),
  ]);

  const needle = q?.toLocaleLowerCase("vi-VN");
  const transactions = needle
    ? allTransactions.filter((tx) => tx.note?.toLocaleLowerCase("vi-VN").includes(needle))
    : allTransactions;

  const base = settings.baseCurrency;
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    const v = convert(tx.amount, tx.currency, base, settings.usdToVndRate);
    if (tx.type === "INCOME") income += v;
    else expense += v;
  }
  const rows = transactions.map(serializeTransaction);
  const hasFilters = Boolean(type || categoryId || q);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thu nhập & Chi tiêu"
        description="Ghi chép và theo dõi các khoản thu chi hằng ngày."
        actions={<AddTransactionButton categories={categories} defaultCurrency={base} />}
      />
      <TransactionFilters categories={categories} />
      <SummaryBar income={income} expense={expense} currency={base} />
      {rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={hasFilters ? "Không có giao dịch phù hợp bộ lọc" : "Chưa có giao dịch nào trong khoảng thời gian này"}
          description={hasFilters ? "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm." : "Ghi lại khoản thu hoặc chi đầu tiên của bạn."}
          action={!hasFilters && <AddTransactionButton categories={categories} defaultCurrency={base} label="Thêm giao dịch đầu tiên" />}
        />
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <TransactionTable rows={rows} categories={categories} />
          </CardContent>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">
        {rows.length} giao dịch · Tổng được quy đổi về {base}
        {base === "VND" ? ` (1 USD = ${settings.usdToVndRate.toLocaleString("vi-VN")} ₫)` : ""}
      </p>
    </div>
  );
}
