import { ArrowLeftRight, LayoutDashboard, LineChart, Repeat, Settings } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/transactions", label: "Thu nhập & Chi tiêu", icon: ArrowLeftRight },
  { href: "/subscriptions", label: "Phí định kỳ", icon: Repeat },
  { href: "/portfolio", label: "Danh mục cổ phiếu", icon: LineChart },
  { href: "/settings", label: "Cài đặt", icon: Settings },
] as const;

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
