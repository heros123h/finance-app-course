import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  // Chi tiêu
  { name: "Tiền thuê nhà", type: "EXPENSE", icon: "Home", color: "#6366f1" },
  { name: "Ăn uống", type: "EXPENSE", icon: "Utensils", color: "#f97316" },
  { name: "Phí đăng ký dịch vụ", type: "EXPENSE", icon: "CreditCard", color: "#ec4899" },
  { name: "Hóa đơn tiện ích", type: "EXPENSE", icon: "Zap", color: "#eab308" },
  { name: "Di chuyển", type: "EXPENSE", icon: "Car", color: "#06b6d4" },
  { name: "Mua sắm", type: "EXPENSE", icon: "ShoppingBag", color: "#8b5cf6" },
  { name: "Y tế & Sức khỏe", type: "EXPENSE", icon: "HeartPulse", color: "#ef4444" },
  { name: "Giải trí", type: "EXPENSE", icon: "Gamepad2", color: "#14b8a6" },
  { name: "Chi tiêu khác", type: "EXPENSE", icon: "MoreHorizontal", color: "#64748b" },
  // Thu nhập
  { name: "Lương", type: "INCOME", icon: "Briefcase", color: "#22c55e" },
  { name: "Thưởng", type: "INCOME", icon: "Gift", color: "#10b981" },
  { name: "Cổ tức & Đầu tư", type: "INCOME", icon: "TrendingUp", color: "#3b82f6" },
  { name: "Thu nhập phụ", type: "INCOME", icon: "Coins", color: "#84cc16" },
] as const;

const settings = [
  { key: "baseCurrency", value: "VND" },
  { key: "usdToVndRate", value: "25500" },
  { key: "autoSyncExchangeRate", value: "true" },
];

async function main() {
  for (const c of categories) {
    await prisma.category.upsert({
      where: { name_type: { name: c.name, type: c.type } },
      update: { icon: c.icon, color: c.color, isSystem: true },
      create: { ...c, isSystem: true },
    });
  }
  for (const s of settings) {
    // Không ghi đè giá trị người dùng đã chỉnh.
    await prisma.appSetting.upsert({ where: { key: s.key }, update: {}, create: s });
  }
  const [cats, sets] = await Promise.all([prisma.category.count(), prisma.appSetting.count()]);
  console.log(`Seed hoàn tất: ${cats} danh mục, ${sets} cài đặt.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
