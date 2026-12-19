import "server-only";
import { prisma } from "./prisma";
import type { Currency } from "./validations";

export type AppSettings = {
  baseCurrency: Currency;
  usdToVndRate: number;
  autoSyncExchangeRate: boolean;
  exchangeRateSyncedAt: Date | null;
};

const DEFAULTS = { baseCurrency: "VND", usdToVndRate: "25500", autoSyncExchangeRate: "true" };

export async function getSettings(): Promise<AppSettings> {
  const rows = await prisma.appSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rate = Number(map.get("usdToVndRate") ?? DEFAULTS.usdToVndRate);
  const syncedAt = map.get("exchangeRateSyncedAt");
  return {
    baseCurrency: map.get("baseCurrency") === "USD" ? "USD" : "VND",
    usdToVndRate: Number.isFinite(rate) && rate > 0 ? rate : Number(DEFAULTS.usdToVndRate),
    autoSyncExchangeRate: (map.get("autoSyncExchangeRate") ?? DEFAULTS.autoSyncExchangeRate) === "true",
    exchangeRateSyncedAt: syncedAt ? new Date(syncedAt) : null,
  };
}

export async function setSetting(key: string, value: string) {
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
}
