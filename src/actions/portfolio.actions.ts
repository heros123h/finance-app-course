"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { holdingSchema, normalizeTicker, type HoldingInput } from "@/lib/validations";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { syncPortfolioPrices, syncSingleStockPrice, type SyncResult } from "@/lib/stock-service";

type HoldingSaveResult = { id: string; warning?: string };

function priceFields(data: HoldingInput) {
  return data.isManualPrice
    ? { latestClosePrice: data.manualPrice ?? null, previousClosePrice: null, priceTradingDate: null, lastSyncedAt: null }
    : {};
}

async function trySync(ticker: string): Promise<string | undefined> {
  try {
    await syncSingleStockPrice(ticker);
    return undefined;
  } catch (e) {
    return e instanceof Error ? e.message : "Không lấy được giá";
  }
}

export async function createHolding(input: HoldingInput): Promise<ActionResult<HoldingSaveResult>> {
  try {
    const data = holdingSchema.parse(input);
    const ticker = normalizeTicker(data.ticker);
    if (await prisma.stockHolding.findUnique({ where: { ticker } })) {
      return { ok: false, error: `Mã ${ticker} đã có trong danh mục. Hãy sửa số lượng của mã hiện có.` };
    }
    const created = await prisma.stockHolding.create({
      data: {
        ticker,
        shares: data.shares,
        averageCost: data.averageCost ?? null,
        currency: data.currency,
        isManualPrice: data.isManualPrice,
        note: data.note ? data.note : null,
        ...priceFields(data),
      },
    });
    // Thêm mới mã tự động → lấy tên công ty và giá đóng cửa ngay lập tức.
    const warning = data.isManualPrice ? undefined : await trySync(ticker);
    revalidatePath("/", "layout");
    return ok({ id: created.id, warning }, `Đã thêm ${ticker} vào danh mục`);
  } catch (e) {
    return fail(e);
  }
}

export async function updateHolding(id: string, input: HoldingInput): Promise<ActionResult<HoldingSaveResult>> {
  try {
    const data = holdingSchema.parse(input);
    const ticker = normalizeTicker(data.ticker);
    const current = await prisma.stockHolding.findUnique({ where: { id } });
    if (!current) return { ok: false, error: "Không tìm thấy mã cổ phiếu." };
    const tickerChanged = current.ticker !== ticker;
    if (tickerChanged && (await prisma.stockHolding.findUnique({ where: { ticker } }))) {
      return { ok: false, error: `Mã ${ticker} đã có trong danh mục.` };
    }
    const needsSync = !data.isManualPrice && (tickerChanged || current.isManualPrice);
    await prisma.stockHolding.update({
      where: { id },
      data: {
        ticker,
        shares: data.shares,
        averageCost: data.averageCost ?? null,
        currency: data.currency,
        isManualPrice: data.isManualPrice,
        note: data.note ? data.note : null,
        ...(tickerChanged ? { companyName: null } : {}),
        ...(needsSync
          ? { latestClosePrice: null, previousClosePrice: null, priceTradingDate: null, lastSyncedAt: null }
          : priceFields(data)),
      },
    });
    const warning = needsSync ? await trySync(ticker) : undefined;
    revalidatePath("/", "layout");
    return ok({ id, warning }, `Đã cập nhật ${ticker}`);
  } catch (e) {
    return fail(e);
  }
}

export async function deleteHolding(id: string): Promise<ActionResult> {
  try {
    const h = await prisma.stockHolding.delete({ where: { id } });
    revalidatePath("/", "layout");
    return ok(undefined, `Đã xóa ${h.ticker} khỏi danh mục`);
  } catch (e) {
    return fail(e);
  }
}

/** Làm mới giá toàn bộ danh mục (force) — dùng cho nút "Cập nhật giá ngay". */
export async function refreshPrices(): Promise<ActionResult<SyncResult>> {
  try {
    const result = await syncPortfolioPrices({ force: true });
    revalidatePath("/", "layout");
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}
