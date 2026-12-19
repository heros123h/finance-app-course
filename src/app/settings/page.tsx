import { connection } from "next/server";
import { Braces, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CurrencySettingsForm } from "@/components/settings/currency-settings-form";
import { CategoryManager } from "@/components/settings/category-manager";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Cài đặt · Tài chính cá nhân" };

export default async function SettingsPage() {
  await connection();
  const [settings, categories] = await Promise.all([
    getSettings(),
    prisma.category.findMany({
      include: { _count: { select: { transactions: true, recurrings: true } } },
      orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Cài đặt & Sao lưu" description="Tiền tệ, tỷ giá, danh mục và xuất dữ liệu." />

      <Card>
        <CardHeader>
          <CardTitle>Tiền tệ & Tỷ giá</CardTitle>
          <CardDescription>Mọi số tiền được lưu theo đơn vị gốc và chỉ quy đổi khi hiển thị tổng.</CardDescription>
        </CardHeader>
        <CardContent>
          <CurrencySettingsForm
            initial={{
              baseCurrency: settings.baseCurrency,
              usdToVndRate: settings.usdToVndRate,
              autoSyncExchangeRate: settings.autoSyncExchangeRate,
            }}
            rateSyncedAt={settings.exchangeRateSyncedAt?.toISOString() ?? null}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quản lý danh mục</CardTitle>
          <CardDescription>Thêm danh mục mới, đổi màu và biểu tượng. Không thể xóa danh mục đang được sử dụng.</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryManager
            categories={categories.map((c) => ({
              id: c.id,
              name: c.name,
              type: c.type,
              icon: c.icon,
              color: c.color,
              isSystem: c.isSystem,
              usage: c._count.transactions + c._count.recurrings,
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Xuất dữ liệu</CardTitle>
          <CardDescription>Dữ liệu được lưu cục bộ trong file prisma/finance.db — hãy sao lưu định kỳ.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="/api/export?format=json" download>
              <Braces /> Sao lưu toàn bộ (JSON)
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/export?format=csv" download>
              <FileSpreadsheet /> Xuất giao dịch (CSV cho Excel)
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
