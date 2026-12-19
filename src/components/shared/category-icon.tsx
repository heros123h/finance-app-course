import {
  Baby, Banknote, Bike, Book, Briefcase, Building2, Bus, Car, CircleHelp, Coffee, Coins, CreditCard, Dog, Dumbbell,
  Film, Fuel, Gamepad2, Gift, GraduationCap, HandCoins, HeartPulse, Home, Landmark, MoreHorizontal, Music, Package,
  PiggyBank, Pill, Plane, Receipt, Repeat, Scissors, Shirt, ShoppingBag, Smartphone, Sparkles, Tag, TrendingUp, Tv,
  Utensils, Wallet, Wifi, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Home, Utensils, CreditCard, Zap, Car, ShoppingBag, HeartPulse, Gamepad2, MoreHorizontal, Briefcase, Gift, TrendingUp,
  Coins, Repeat, Wallet, PiggyBank, GraduationCap, Plane, Baby, Dog, Shirt, Smartphone, Wifi, Dumbbell, Film, Music,
  Book, Coffee, Fuel, Bus, Bike, Receipt, Landmark, Banknote, HandCoins, Building2, Sparkles, Tag, Tv, Pill, Scissors,
  Wrench, Package,
};

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({
  icon,
  color,
  className,
  size = "md",
}: {
  icon: string;
  color: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const Icon = CATEGORY_ICONS[icon] ?? CircleHelp;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "size-6" : "size-8",
        className,
      )}
      style={{ backgroundColor: `${color}22`, color }}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
    </span>
  );
}
