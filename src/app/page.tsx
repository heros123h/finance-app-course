import Link from "next/link";
import { connection } from "next/server";
import { addMonths, endOfMonth, startOfMonth } from "date-fns";
import { ArrowDownRight, ArrowUpRight, PieChart as PieIcon, PiggyBank, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { AutoSync } from "@/components/portfolio/auto-sync";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { CashflowChart, type CashflowPoint } from "@/components/dashboard/cashflow-chart";
import { CategoryPieChart, type CategorySlice } from "@/components/dashboard/category-pie-chart";
import { UpcomingBills } from "@/components/dashboard/upcoming-bills";
import { TopHoldings } from "@/components/dashboard/top-holdings";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { ChangeText } from "@/components/shared/change-text";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { getCategories, getHoldings, serializeRecurring, serializeTransaction } from "@/lib/queries";
import { computePortfolio } from "@/lib/portfolio-calc";
import { convert, formatCurrency, formatPercent, formatSignedCurrency, percentChange } from "@/lib/currency";
import { formatDateTime, formatMonthLabel, formatShortMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";

const MAX_SLICES = 7;

function Compare({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) {
  const pct = percentChange(current, previous);
  if (pct === null) return <span>Chưa có dữ liệu tháng trước</span>;
  const good = invert ? pct <= 0 : pct >= 0;
  return (
    <span>
      <span className={cn("font-medium", good ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400")}>
        {formatPercent(pct, { signed: true, digits: 1 })}
      </span>{" "}
      so với tháng trước
    </span>
  );
}

export default async function DashboardPage() {
  await connection();
  const now = new Date();
  const monthStart = startOfMonth(now);
  const sixStart = startOfMonth(addMonths(now, -5));

  const [txs, recent, upcoming, holdings, categories, settings] = await Promise.all([
    prisma.transaction.findMany({
      where: { date: { gte: sixStart, lte: endOfMonth(now) } },
      include: { category: true },
    }),
    prisma.transaction.findMany({ include: { category: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 5 }),
    prisma.recurringExpense.findMany({ where: { isActive: true }, include: { category: true }, orderBy: { nextDueDate: "asc" }, take: 5 }),
    getHoldings(),
    getCategories(),
    getSettings(),
  ]);

  const base = settings.baseCurrency;
  const rate = settings.usdToVndRate;

  // 6 tháng gần nhất
  const months: (CashflowPoint & { start: Date })[] = Array.from({ length: 6 }, (_, i) => {
    const start = startOfMonth(addMonths(now, i - 5));
    return { start, label: formatShortMonth(start), income: 0, expense: 0 };
  });
  const sliceMap = new Map<string, CategorySlice>();
  for (const tx of txs) {
    const v = convert(tx.amount, tx.currency, base, rate);
    const m = months.find((mm) => tx.date >= mm.start && tx.date <= endOfMonth(mm.start));
    if (!m) continue;
    if (tx.type === "INCOME") m.income += v;
    else m.expense += v;
    if (tx.type === "EXPENSE" && tx.date >= monthStart) {
      const s = sliceMap.get(tx.categoryId) ?? { id: tx.categoryId, name: tx.category.name, color: tx.category.color, value: 0 };
      s.value += v;
      sliceMap.set(tx.categoryId, s);
    }
  }
  const cur = months[5];
  const prev = months[4];
  const net = cur.income - cur.expense;
  const savingsRate = cur.income > 0 ? (net / cur.income) * 100 : null;

  const sorted = [...sliceMap.values()].sort((a, b) => b.value - a.value);
  const slices: CategorySlice[] =
    sorted.length > MAX_SLICES + 1
      ? [
          ...sorted.slice(0, MAX_SLICES),
          { id: "other", name: "Khác", color: "var(--chart-other)", value: sorted.slice(MAX_SLICES).reduce((s, x) => s + x.value, 0) },
        ]
      : sorted;

  const portfolio = computePortfolio(holdings, base, rate);
  const chartData = months.map(({ label, income, expense }) => ({
    label,
    income: Math.round(income * 100) / 100,
    expense: Math.round(expense * 100) / 100,
  }));

  return (
    <div className="space-y-6">
      <AutoSync />
      <PageHeader
        title="Tổng quan"
        description={`${formatMonthLabel(now)} · Số liệu quy đổi về ${base}`}
        actions={<AddTransactionButton categories={categories} defaultCurrency={base} />}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Thu nhập tháng này" value={formatCurrency(cur.income, base)} icon={ArrowUpRight} footer={<Compare current={cur.income} previous={prev.income} />} />
        <KpiCard label="Chi tiêu tháng này" value={formatCurrency(cur.expense, base)} icon={ArrowDownRight} footer={<Compare current={cur.expense} previous={prev.expense} invert />} />
        <KpiCard
          label="Dòng tiền ròng tháng này"
          value={formatSignedCurrency(net, base)}
          valueClassName={net > 0 ? "text-emerald-600 dark:text-emerald-400" : net < 0 ? "text-rose-600 dark:text-rose-400" : undefined}
          icon={Wallet}
          footer={savingsRate === null ? "Chưa có thu nhập tháng này" : <>Tỷ lệ tiết kiệm: <span className="font-medium text-foreground">{formatPercent(savingsRate, { digits: 1 })}</span></>}
        />
        <KpiCard
          label="Tổng giá trị danh mục cổ phiếu"
          value={formatCurrency(portfolio.totalValue, base)}
          icon={PiggyBank}
          footer={
            <div className="space-y-0.5">
              {portfolio.hasCostData && (
                <p>
                  Lãi/Lỗ: <ChangeText value={null} pct={portfolio.totalPnlPct} className="font-medium" />
                </p>
              )}
              <p>Cập nhật giá: {portfolio.lastSyncedAt ? formatDateTime(new Date(portfolio.lastSyncedAt)) : "chưa có"}</p>
            </div>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Thu nhập & Chi tiêu 6 tháng gần nhất</CardTitle>
          </CardHeader>
          <CardContent>
            <CashflowChart data={chartData} currency={base} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cơ cấu chi tiêu tháng này</CardTitle>
          </CardHeader>
          <CardContent>
            {slices.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <PieIcon className="size-6" />
                Chưa có khoản chi nào trong tháng này.
              </div>
            ) : (
              <CategoryPieChart data={slices} currency={base} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Phí dịch vụ & Hóa đơn sắp đến hạn</CardTitle>
            <CardAction>
              <Button asChild variant="link" size="sm">
                <Link href="/subscriptions">Xem tất cả</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <UpcomingBills items={upcoming.map(serializeRecurring)} />
          </CardContent>
        </Card>
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Top cổ phiếu nắm giữ</CardTitle>
              <CardAction>
                <Button asChild variant="link" size="sm">
                  <Link href="/portfolio">Danh mục</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <TopHoldings rows={portfolio.rows.slice(0, 5)} currency={base} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Giao dịch gần đây</CardTitle>
              <CardAction>
                <Button asChild variant="link" size="sm">
                  <Link href="/transactions">Xem tất cả</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <RecentTransactions rows={recent.map(serializeTransaction)} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
