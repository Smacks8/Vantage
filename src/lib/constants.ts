export const ACCOUNT_TYPES = [
  { value: "CASH", label: "Cash Wallet" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "MOBILE_BANKING", label: "Mobile Banking" },
] as const;

export const TRANSACTION_TYPES = [
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
] as const;

export type CategoryMeta = {
  name: string;
  // tailwind text/bg accent + hex for charts
  hex: string;
  type: "EXPENSE" | "INCOME";
};

export const CATEGORIES: CategoryMeta[] = [
  { name: "Rent", hex: "#6366f1", type: "EXPENSE" },
  { name: "Food", hex: "#f59e0b", type: "EXPENSE" },
  { name: "Groceries", hex: "#10b981", type: "EXPENSE" },
  { name: "Utilities", hex: "#06b6d4", type: "EXPENSE" },
  { name: "Tuition", hex: "#ef4444", type: "EXPENSE" },
  { name: "Transport", hex: "#8b5cf6", type: "EXPENSE" },
  { name: "Health", hex: "#ec4899", type: "EXPENSE" },
  { name: "Shopping", hex: "#f97316", type: "EXPENSE" },
  { name: "Entertainment", hex: "#14b8a6", type: "EXPENSE" },
  { name: "Subscriptions", hex: "#a855f7", type: "EXPENSE" },
  { name: "Fees & Charges", hex: "#64748b", type: "EXPENSE" },
  { name: "Other", hex: "#94a3b8", type: "EXPENSE" },
  { name: "Income", hex: "#22c55e", type: "INCOME" },
  { name: "Other Income", hex: "#84cc16", type: "INCOME" },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function categoryColor(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.hex ?? "#94a3b8";
}

export function accountTypeLabel(type: string): string {
  return ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;
}
