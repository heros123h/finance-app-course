import { connection } from "next/server";
import { Activity, CandlestickChart, LineChart, PiggyBank } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { ChangeText } from "@/components/shared/change-text";
import { AddHoldingButton } from "@/components/portfolio/add-holding-button";
import { PortfolioTable } from "@/components/portfolio/portfolio-table";
import { SyncPriceButton } from "@/components/portfolio/sync-price-button";
import { AutoSync } from "@/components/portfolio/auto-sync";
import { getHoldings } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { computePortfolio } from "@/lib/portfolio-calc";
import { formatCurrency } from "@/lib/currency";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Danh mục cổ phiếu · Tài chính cá nhân" };

export default async function PortfolioPage() {
  await connection();
  const [holdings, settings] = await Promise.all([getHoldings(), getSettings()]);
  const base = settings.baseCurrency;
  const p = computePortfolio(holdings, base, settings.usdToVndRate);

  return (
    <div className="space-y-6">
      <AutoSync />
      <PageHeader
        title="Danh mục cổ phiếu"
        description="Theo dõi giá trị và lãi/lỗ tạm tính dựa trên giá đóng cửa mới nhất mỗi ngày."
        actions={<AddHoldingButton />}
      />

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>
          Cập nhật giá lần cuối: {p.lastSyncedAt ? formatDateTime(new Date(p.lastSyncedAt)) : "chưa có"}
        </span>
        <SyncPriceButton />
        {base === "VND" && <span>· 1 USD = {settings.usdToVndRate.toLocaleString("vi-VN")} ₫</span>}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              Tổng giá trị thị trường <PiggyBank className="size-4" />
            </div>
            <p className="text-xl font-semibold tabular-nums">{formatCurrency(p.totalValue, base)}</p>
            <p className="text-xs text-muted-foreground">
              {holdings.length} mã{p.missingPrice > 0 ? ` · ${p.missingPrice} mã chưa có giá` : ""}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              Lãi / Lỗ chưa thực hiện <CandlestickChart className="size-4" />
            </div>
            {p.hasCostData ? (
              <>
                <ChangeText value={p.totalPnl} pct={null} currency={base} className="text-xl font-semibold" />
                <p className="text-xs">
                  <ChangeText value={null} pct={p.totalPnlPct} /> <span className="text-muted-foreground">trên vốn {formatCurrency(p.totalCost, base)}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-muted-foreground">—</p>
                <p className="text-xs text-muted-foreground">Nhập giá vốn để tính lãi/lỗ</p>
              </>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              Biến động trong phiên <Activity className="size-4" />
            </div>
            <ChangeText value={p.dayChange} pct={null} currency={base} className="text-xl font-semibold" />
            <p className="text-xs">
              <ChangeText value={null} pct={p.dayChangePct} /> <span className="text-muted-foreground">so với giá đóng cửa phiên trước</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {holdings.length === 0 ? (
        <EmptyState
          icon={LineChart}
          title="Chưa có cổ phiếu nào trong danh mục"
          description="Nhập mã (VD: AAPL, NVDA, FPT.VN) và số lượng — giá đóng cửa sẽ được cập nhật tự động."
          action={<AddHoldingButton label="Thêm mã cổ phiếu đầu tiên" />}
        />
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <PortfolioTable rows={p.rows} />
          </CardContent>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">
        Giá trị tổng được quy đổi về {base}. Lãi/lỗ chỉ tính trên các mã có nhập giá vốn. Dữ liệu giá từ Yahoo Finance có thể trễ.
      </p>
    </div>
  );
}
