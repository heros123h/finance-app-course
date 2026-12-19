"use server";

import { revalidatePath } from "next/cache";
import { settingsSchema, type SettingsInput } from "@/lib/validations";
import { setSetting } from "@/lib/settings";
import { syncExchangeRate } from "@/lib/stock-service";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export async function updateSettings(input: SettingsInput): Promise<ActionResult> {
  try {
    const data = settingsSchema.parse(input);
    await setSetting("baseCurrency", data.baseCurrency);
    await setSetting("usdToVndRate", String(data.usdToVndRate));
    await setSetting("autoSyncExchangeRate", data.autoSyncExchangeRate ? "true" : "false");
    revalidatePath("/", "layout");
    return ok(undefined, "Đã lưu cài đặt");
  } catch (e) {
    return fail(e);
  }
}

export async function syncExchangeRateNow(): Promise<ActionResult<{ rate: number }>> {
  try {
    const rate = await syncExchangeRate();
    revalidatePath("/", "layout");
    return ok({ rate }, `Đã cập nhật tỷ giá: 1 USD = ${rate.toLocaleString("vi-VN")} ₫`);
  } catch (e) {
    return fail(e, "Không cập nhật được tỷ giá USD/VND");
  }
}
