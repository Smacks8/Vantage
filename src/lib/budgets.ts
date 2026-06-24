import { prisma } from "@/lib/prisma";
import { CATEGORIES } from "@/lib/constants";

const round = (n: number) => Math.round(n * 100) / 100;

export async function getBudgetData(userId: string) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const [budgets, monthTxns] = await Promise.all([
    prisma.budget.findMany({ where: { userId } }),
    prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", date: { gte: monthStart } },
      select: { category: true, amountUsd: true, amountInr: true },
    }),
  ]);

  // This-month spend per category
  const spend = new Map<string, { usd: number; inr: number }>();
  for (const t of monthTxns) {
    const c = spend.get(t.category) ?? { usd: 0, inr: 0 };
    c.usd += t.amountUsd; c.inr += t.amountInr;
    spend.set(t.category, c);
  }

  const budgetByCat = new Map(budgets.map((b) => [b.category, b.amountUsd]));

  // Show any category that has a budget or spending this month.
  const cats = new Set<string>([...budgetByCat.keys(), ...spend.keys()]);
  const items = [...cats]
    .map((category) => {
      const budgetUsd = budgetByCat.get(category) ?? null;
      const s = spend.get(category) ?? { usd: 0, inr: 0 };
      return {
        category,
        budgetUsd,
        spentUsd: round(s.usd),
        spentInr: round(s.inr),
        pct: budgetUsd && budgetUsd > 0 ? Math.round((s.usd / budgetUsd) * 100) : null,
      };
    })
    .sort((a, b) => {
      // budgeted first, then by spend
      if ((b.budgetUsd ?? 0) !== (a.budgetUsd ?? 0)) return (b.budgetUsd ?? 0) - (a.budgetUsd ?? 0);
      return b.spentUsd - a.spentUsd;
    });

  const totalBudgetUsd = round(budgets.reduce((s, b) => s + b.amountUsd, 0));
  let totalSpentUsd = 0, totalSpentInr = 0;
  for (const t of monthTxns) { totalSpentUsd += t.amountUsd; totalSpentInr += t.amountInr; }

  // Expense categories not yet budgeted (for the "add budget" picker)
  const availableCategories = CATEGORIES.filter(
    (c) => c.type === "EXPENSE" && !budgetByCat.has(c.name)
  ).map((c) => c.name);

  return {
    monthLabel,
    items,
    totalBudgetUsd,
    totalSpentUsd: round(totalSpentUsd),
    totalSpentInr: round(totalSpentInr),
    availableCategories,
  };
}

export type BudgetData = Awaited<ReturnType<typeof getBudgetData>>;
