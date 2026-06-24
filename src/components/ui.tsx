"use client";

import {
  Home,
  Utensils,
  ShoppingCart,
  Zap,
  GraduationCap,
  Bus,
  HeartPulse,
  ShoppingBag,
  Clapperboard,
  Repeat,
  Receipt,
  Shapes,
  PlusCircle,
  Banknote,
  Wallet,
  CreditCard,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { categoryColor } from "@/lib/constants";

export type Currency = "USD" | "INR";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Rent: Home,
  Food: Utensils,
  Groceries: ShoppingCart,
  Utilities: Zap,
  Tuition: GraduationCap,
  Transport: Bus,
  Health: HeartPulse,
  Shopping: ShoppingBag,
  Entertainment: Clapperboard,
  Subscriptions: Repeat,
  "Fees & Charges": Receipt,
  Other: Shapes,
  Income: Banknote,
  "Other Income": PlusCircle,
};

export function CategoryIcon({
  category,
  size = 16,
}: {
  category: string;
  size?: number;
}) {
  const Icon = CATEGORY_ICONS[category] ?? Receipt;
  const color = categoryColor(category);
  return (
    <span
      className="flex items-center justify-center rounded-lg"
      style={{
        width: size + 18,
        height: size + 18,
        background: `${color}1f`,
        color,
      }}
    >
      <Icon size={size} />
    </span>
  );
}

const ACCOUNT_ICONS: Record<string, LucideIcon> = {
  CASH: Wallet,
  CREDIT_CARD: CreditCard,
  MOBILE_BANKING: Smartphone,
};

export function AccountIcon({ type, size = 18 }: { type: string; size?: number }) {
  const Icon = ACCOUNT_ICONS[type] ?? Wallet;
  return <Icon size={size} />;
}

export function TypePill({ type }: { type: string }) {
  const income = type === "INCOME";
  return (
    <span
      className={`chip ${
        income
          ? "bg-positive/10 text-positive"
          : "bg-ink-faint/10 text-ink-soft"
      }`}
    >
      {income ? "Income" : "Expense"}
    </span>
  );
}

export function CurrencyToggle({
  value,
  onChange,
}: {
  value: Currency;
  onChange: (c: Currency) => void;
}) {
  return (
    <div className="inline-flex rounded-xl border border-border bg-surface-2 p-0.5 text-sm">
      {(["USD", "INR"] as Currency[]).map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
            value === c
              ? "bg-brand text-white shadow-sm"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          {c === "USD" ? "$ USD" : "₹ INR"}
        </button>
      ))}
    </div>
  );
}
