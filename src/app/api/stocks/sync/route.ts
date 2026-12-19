import { revalidatePath } from "next/cache";
import { syncPortfolioPrices } from "@/lib/stock-service";

/** POST { force?: boolean } — đồng bộ giá đóng cửa cổ phiếu & tỷ giá theo quy tắc cache theo ngày. */
export async function POST(request: Request) {
  let force = false;
  try {
    const body = (await request.json()) as { force?: unknown };
    force = body?.force === true;
  } catch {
    // body rỗng → force = false
  }
  try {
    const result = await syncPortfolioPrices({ force });
    if (result.updated.length > 0 || result.exchangeRate !== null) revalidatePath("/", "layout");
    return Response.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Lỗi không xác định";
    return Response.json({ error: message }, { status: 500 });
  }
}
