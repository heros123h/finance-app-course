import "server-only";
import YahooFinance from "yahoo-finance2";
import { isToday } from "date-fns";
import { prisma } from "./prisma";
import { getSettings, setSetting } from "./settings";

const yahooFinance = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

const QUOTE_TIMEOUT_MS = 12_000;
export const USD_VND_TICKER = "USDVND=X";

export type StockQuote = {
  ticker: string;
  price: number;
  previousClose: number | null;
  name: string | null;
  currency: string | null;
  tradingDate: string | null; // YYYY-MM-DD theo múi giờ của sàn
};

export type SyncResult = {
  checked: number;
  updated: string[];
  warnings: string[];
  exchangeRate: number | null;
  lastSyncedAt: string | null;
};

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Hết thời gian chờ khi lấy giá ${label}`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

/** Ngày giao dịch (YYYY-MM-DD) theo múi giờ của sàn, tránh lệch ngày với cổ phiếu Mỹ. */
function tradingDateOf(time: Date | undefined, timeZone: string | undefined): string | null {
  if (!time) return null;
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
  } catch {
    return new Intl.DateTimeFormat("en-CA").format(time);
  }
}

function describeError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|network/i.test(msg)) return "Không có kết nối mạng tới Yahoo Finance";
  return msg;
}

/** Lấy giá đóng cửa mới nhất (EOD) của một mã từ Yahoo Finance. */
export async function fetchQuote(rawTicker: string): Promise<StockQuote> {
  const ticker = rawTicker.trim().toUpperCase();
  let q: Awaited<ReturnType<typeof yahooFinance.quote>> | undefined;
  try {
    q = await withTimeout(yahooFinance.quote(ticker), QUOTE_TIMEOUT_MS, ticker);
  } catch (e) {
    throw new Error(`${ticker}: ${describeError(e)}`);
  }
  if (!q || typeof q.regularMarketPrice !== "number" || !Number.isFinite(q.regularMarketPrice)) {
    throw new Error(`${ticker}: Không tìm thấy mã trên Yahoo Finance`);
  }
  // Với mã .VN, Yahoo trả giá đầy đủ theo VND (VD: FPT.VN ≈ 47050) → giữ nguyên, không quy đổi.
  return {
    ticker,
    price: q.regularMarketPrice,
    previousClose: typeof q.regularMarketPreviousClose === "number" ? q.regularMarketPreviousClose : null,
    name: q.shortName || q.longName || null,
    currency: q.currency ?? null,
    tradingDate: tradingDateOf(q.regularMarketTime, q.exchangeTimezoneName),
  };
}

/** Đồng bộ giá cho một mã đang có trong danh mục. Ném lỗi nếu thất bại (giá cũ được giữ nguyên). */
export async function syncSingleStockPrice(ticker: string) {
  const holding = await prisma.stockHolding.findUnique({ where: { ticker: ticker.trim().toUpperCase() } });
  if (!holding) throw new Error(`${ticker}: Không có trong danh mục`);
  const quote = await fetchQuote(holding.ticker);
  return prisma.stockHolding.update({
    where: { id: holding.id },
    data: {
      latestClosePrice: quote.price,
      previousClosePrice: quote.previousClose,
      priceTradingDate: quote.tradingDate,
      lastSyncedAt: new Date(),
      companyName: holding.companyName || quote.name,
    },
  });
}

/** Cập nhật tỷ giá USD/VND từ mã USDVND=X. */
export async function syncExchangeRate(): Promise<number> {
  const quote = await fetchQuote(USD_VND_TICKER);
  if (quote.price < 1000) throw new Error(`${USD_VND_TICKER}: Tỷ giá trả về bất thường (${quote.price})`);
  const rate = Math.round(quote.price);
  await setSetting("usdToVndRate", String(rate));
  await setSetting("exchangeRateSyncedAt", new Date().toISOString());
  return rate;
}

/**
 * Daily Cache Rule:
 * - force = false: chỉ gọi API cho mã không nhập giá thủ công và chưa đồng bộ trong hôm nay (giờ địa phương).
 * - force = true: làm mới mọi mã không thủ công và tỷ giá USDVND=X (nếu bật tự động).
 * Một mã lỗi không ảnh hưởng mã khác (Promise.allSettled); giá cũ được giữ nguyên.
 */
export async function syncPortfolioPrices({ force = false }: { force?: boolean } = {}): Promise<SyncResult> {
  const [holdings, settings] = await Promise.all([
    prisma.stockHolding.findMany({ where: { isManualPrice: false } }),
    getSettings(),
  ]);
  const targets = force ? holdings : holdings.filter((h) => !h.lastSyncedAt || !isToday(h.lastSyncedAt));
  const syncRate =
    settings.autoSyncExchangeRate &&
    (force || !settings.exchangeRateSyncedAt || !isToday(settings.exchangeRateSyncedAt));

  const [stockResults, rateResult] = await Promise.all([
    Promise.allSettled(targets.map((h) => syncSingleStockPrice(h.ticker))),
    syncRate ? Promise.allSettled([syncExchangeRate()]) : Promise.resolve([]),
  ]);

  const updated: string[] = [];
  const warnings: string[] = [];
  stockResults.forEach((r, i) => {
    if (r.status === "fulfilled") updated.push(targets[i].ticker);
    else warnings.push(r.reason instanceof Error ? r.reason.message : `${targets[i].ticker}: Lỗi không xác định`);
  });

  let exchangeRate: number | null = null;
  const rr = rateResult[0];
  if (rr?.status === "fulfilled") exchangeRate = rr.value;
  else if (rr?.status === "rejected") {
    warnings.push(`Không cập nhật được tỷ giá USD/VND — ${rr.reason instanceof Error ? rr.reason.message : "lỗi"}`);
  }

  const latest = await prisma.stockHolding.aggregate({ _max: { lastSyncedAt: true } });
  return {
    checked: targets.length,
    updated,
    warnings,
    exchangeRate,
    lastSyncedAt: latest._max.lastSyncedAt?.toISOString() ?? null,
  };
}
