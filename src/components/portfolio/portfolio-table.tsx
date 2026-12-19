"use client";

import { useState } from "react";
import { Hand, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ChangeText } from "@/components/shared/change-text";
import { deleteHolding } from "@/actions/portfolio.actions";
import { formatCurrency, formatNumber, formatPercent, formatPrice } from "@/lib/currency";
import type { HoldingMetrics } from "@/lib/portfolio-calc";
import { HoldingFormModal } from "./holding-form-modal";

export function PortfolioTable({ rows }: { rows: HoldingMetrics[] }) {
  const [editing, setEditing] = useState<HoldingMetrics | null>(null);
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã & Tên công ty</TableHead>
            <TableHead className="text-right">Số lượng</TableHead>
            <TableHead className="text-right">Giá vốn TB</TableHead>
            <TableHead className="text-right">Giá đóng cửa</TableHead>
            <TableHead className="text-right">Thay đổi phiên</TableHead>
            <TableHead className="text-right">Giá trị thị trường</TableHead>
            <TableHead className="text-right">Lãi / Lỗ</TableHead>
            <TableHead className="text-right">Tỷ trọng</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Hành động</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((h) => (
            <TableRow key={h.id}>
              <TableCell className="max-w-56">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{h.ticker}</span>
                  {h.isManualPrice && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge variant="outline" className="gap-1">
                          <Hand className="size-3" /> Thủ công
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>Giá nhập thủ công, không đồng bộ tự động</TooltipContent>
                    </Tooltip>
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">{h.companyName ?? "—"}</p>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatNumber(h.shares)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatPrice(h.averageCost, h.currency)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {h.latestClosePrice === null ? (
                  <span className="text-xs text-muted-foreground">Chưa có giá</span>
                ) : (
                  <>
                    {formatPrice(h.latestClosePrice, h.currency)}
                    {h.priceTradingDate && <p className="text-xs text-muted-foreground">{h.priceTradingDate.split("-").reverse().join("/")}</p>}
                  </>
                )}
              </TableCell>
              <TableCell className="text-right">
                <ChangeText value={h.dayChange} pct={h.dayChangePct} currency={h.currency} stacked />
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {h.marketValue === null ? "—" : formatCurrency(h.marketValue, h.currency)}
              </TableCell>
              <TableCell className="text-right">
                <ChangeText value={h.pnl} pct={h.pnlPct} currency={h.currency} stacked />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex flex-col items-end gap-1">
                  <span className="tabular-nums">{formatPercent(h.weight, { digits: 1 })}</span>
                  <div className="h-1 w-14 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, h.weight)}%` }} />
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${h.ticker}`} onClick={() => setEditing(h)}>
                    <Pencil />
                  </Button>
                  <ConfirmDialog
                    title={`Xóa ${h.ticker} khỏi danh mục?`}
                    description="Dữ liệu số lượng và giá vốn của mã này sẽ bị xóa. Hành động này không thể hoàn tác."
                    onConfirm={async () => {
                      const res = await deleteHolding(h.id);
                      if (res.ok) toast.success(res.message);
                      else toast.error(res.error);
                      return res.ok;
                    }}
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${h.ticker}`} className="text-muted-foreground hover:text-destructive">
                        <Trash2 />
                      </Button>
                    }
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <HoldingFormModal open={!!editing} onOpenChange={(o) => !o && setEditing(null)} holding={editing} />
    </>
  );
}
