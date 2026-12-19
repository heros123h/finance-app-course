import { convert } from "./currency";

export type HoldingLike = {
  id: string;
  ticker: string;
  companyName: string | null;
  shares: number;
  averageCost: number | null;
  currency: string;
  latestClosePrice: number | null;
  previousClosePrice: number | null;
  priceTradingDate: string | null;
  lastSyncedAt: string | null; // ISO
  isManualPrice: boolean;
  note: string | null;
};

export type HoldingMetrics = HoldingLike & {
  marketValue: number | null; // theo tiền tệ của mã
  marketValueBase: number; // quy về baseCurrency
  costBasis: number | null;
  pnl: number | null;
  pnlPct: number | null;
  dayChange: number | null; // trên 1 CP
  dayChangePct: number | null;
  weight: number; // %
};

export type PortfolioSummary = {
  rows: HoldingMetrics[];
  totalValue: number;
  totalCost: number;
  totalPnl: number;
  totalPnlPct: number | null;
  hasCostData: boolean;
  dayChange: number;
  dayChangePct: number | null;
  lastSyncedAt: string | null;
  missingPrice: number;
};

export function computePortfolio(holdings: HoldingLike[], base: string, rate: number): PortfolioSummary {
  const toBase = (v: number, cur: string) => convert(v, cur, base, rate);
  let totalValue = 0;
  let totalCost = 0;
  let pnlValue = 0;
  let dayChange = 0;
  let prevValue = 0;
  let hasCostData = false;
  let missingPrice = 0;
  let lastSyncedAt: string | null = null;

  const rows = holdings.map((h) => {
    const price = h.latestClosePrice;
    const marketValue = price !== null ? price * h.shares : null;
    const marketValueBase = marketValue !== null ? toBase(marketValue, h.currency) : 0;
    const costBasis = h.averageCost !== null ? h.averageCost * h.shares : null;
    const pnl = marketValue !== null && costBasis !== null ? marketValue - costBasis : null;
    const pnlPct = pnl !== null && costBasis ? (pnl / costBasis) * 100 : null;
    const dayChangePer = price !== null && h.previousClosePrice ? price - h.previousClosePrice : null;
    const dayChangePct = dayChangePer !== null && h.previousClosePrice ? (dayChangePer / h.previousClosePrice) * 100 : null;

    if (price === null) missingPrice++;
    totalValue += marketValueBase;
    if (pnl !== null && costBasis !== null) {
      hasCostData = true;
      totalCost += toBase(costBasis, h.currency);
      pnlValue += toBase(pnl, h.currency);
    }
    if (dayChangePer !== null && h.previousClosePrice) {
      dayChange += toBase(dayChangePer * h.shares, h.currency);
      prevValue += toBase(h.previousClosePrice * h.shares, h.currency);
    }
    if (h.lastSyncedAt && (!lastSyncedAt || h.lastSyncedAt > lastSyncedAt)) lastSyncedAt = h.lastSyncedAt;

    return { ...h, marketValue, marketValueBase, costBasis, pnl, pnlPct, dayChange: dayChangePer, dayChangePct, weight: 0 };
  });

  for (const r of rows) r.weight = totalValue > 0 ? (r.marketValueBase / totalValue) * 100 : 0;
  rows.sort((a, b) => b.marketValueBase - a.marketValueBase);

  return {
    rows,
    totalValue,
    totalCost,
    totalPnl: pnlValue,
    totalPnlPct: hasCostData && totalCost > 0 ? (pnlValue / totalCost) * 100 : null,
    hasCostData,
    dayChange,
    dayChangePct: prevValue > 0 ? (dayChange / prevValue) * 100 : null,
    lastSyncedAt,
    missingPrice,
  };
}
