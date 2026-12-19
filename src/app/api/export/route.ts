import { format } from "date-fns";
import { prisma } from "@/lib/prisma";

const TYPE_LABEL: Record<string, string> = { INCOME: "Thu nhập", EXPENSE: "Chi tiêu" };

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** GET ?format=json (backup toàn phần) | csv (danh sách giao dịch, UTF-8 BOM cho Excel). */
export async function GET(request: Request) {
  const fmt = new URL(request.url).searchParams.get("format") ?? "json";
  const stamp = format(new Date(), "yyyyMMdd-HHmm");

  if (fmt === "csv") {
    const txs = await prisma.transaction.findMany({ include: { category: true }, orderBy: { date: "desc" } });
    const header = ["Ngày", "Loại", "Danh mục", "Số tiền", "Tiền tệ", "Ghi chú", "Từ khoản định kỳ"];
    const lines = txs.map((t) =>
      [format(t.date, "yyyy-MM-dd"), TYPE_LABEL[t.type] ?? t.type, t.category.name, t.amount, t.currency, t.note ?? "", t.recurringId ? "Có" : ""]
        .map(csvCell)
        .join(","),
    );
    const body = "\uFEFF" + [header.join(","), ...lines].join("\r\n");
    return new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="giao-dich-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (fmt !== "json") return Response.json({ error: "format phải là json hoặc csv" }, { status: 400 });

  const [categories, transactions, recurringExpenses, stockHoldings, appSettings] = await Promise.all([
    prisma.category.findMany(),
    prisma.transaction.findMany({ orderBy: { date: "asc" } }),
    prisma.recurringExpense.findMany(),
    prisma.stockHolding.findMany(),
    prisma.appSetting.findMany(),
  ]);
  const backup = {
    app: "personal-finance-tracker",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: { categories, transactions, recurringExpenses, stockHoldings, appSettings },
  };
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tai-chinh-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
