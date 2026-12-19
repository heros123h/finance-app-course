import { connection } from "next/server";
import { AlarmClock, CalendarDays, Repeat, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { AddSubscriptionButton } from "@/components/subscriptions/add-subscription-button";
import { SubscriptionList } from "@/components/subscriptions/subscription-list";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { getCategories, serializeRecurring } from "@/lib/queries";
import { convert, formatCurrency, monthlyEquivalent } from "@/lib/currency";
import { upcomingWindowEnd } from "@/lib/dates";

export const metadata = { title: "Phí định kỳ · Tài chính cá nhân" };

export default async function SubscriptionsPage() {
  await connection();
  const [items, categories, settings] = await Promise.all([
    prisma.recurringExpense.findMany({
      include: { category: true },
      orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }],
    }),
    getCategories(),
    getSettings(),
  ]);

  const base = settings.baseCurrency;
  const active = items.filter((i) => i.isActive);
  const monthly = active.reduce(
    (sum, i) => sum + convert(monthlyEquivalent(i.amount, i.billingCycle), i.currency, base, settings.usdToVndRate),
    0,
  );
  const windowEnd = upcomingWindowEnd();
  const dueSoon = active.filter((i) => i.nextDueDate < windowEnd).length;

  const stats = [
    { label: "Tổng chi phí cam kết / tháng", value: formatCurrency(monthly, base), icon: Wallet, sub: `${active.length} khoản đang hoạt động` },
    { label: "Tổng dự kiến chi trong năm", value: formatCurrency(monthly * 12, base), icon: CalendarDays, sub: "Cam kết tháng × 12" },
    {
      label: "Sắp đến hạn / quá hạn",
      value: `${dueSoon} khoản`,
      icon: AlarmClock,
      sub: "Trong 7 ngày tới hoặc đã quá hạn",
      tone: dueSoon > 0 ? "text-orange-600 dark:text-orange-400" : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Phí định kỳ & Chi cố định"
        description="Quản lý các khoản lặp lại hàng tháng, quý, năm và ghi nhận thanh toán chỉ với một cú nhấp."
        actions={<AddSubscriptionButton categories={categories} defaultCurrency={base} />}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, sub, tone }) => (
          <Card key={label} size="sm">
            <CardContent className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                {label}
                <Icon className="size-4" />
              </div>
              <p className={`text-xl font-semibold tabular-nums ${tone ?? ""}`}>{value}</p>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Chưa có khoản định kỳ nào"
          description="Thêm tiền thuê nhà, Netflix, Spotify, Internet… để theo dõi chi phí cố định mỗi tháng."
          action={<AddSubscriptionButton categories={categories} defaultCurrency={base} label="Thêm khoản định kỳ đầu tiên" />}
        />
      ) : (
        <SubscriptionList items={items.map(serializeRecurring)} categories={categories} />
      )}
    </div>
  );
}
