import { prisma } from "@/lib/prisma";
import { monthKey } from "@/lib/format";
import { categoryColor } from "@/lib/constants";

export const RANGES = [
  { key: "thisMonth", label: "This month" },
  { key: "3m", label: "Last 3 months" },
  { key: "6m", label: "Last 6 months" },
  { key: "12m", label: "Last 12 months" },
  { key: "all", label: "All time" },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

export function rangeCutoff(key: string): Date | null {
  const now = new Date();
  switch (key) {
    case "thisMonth":
      return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    case "3m":
      return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
    case "6m":
      return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
    case "12m":
      return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    case "all":
    default:
      return null;
  }
}

const round = (n: number) => Math.round(n * 100) / 100;

export async function getAnalyticsData(userId: string, rangeKey: string) {
  const cutoff = rangeCutoff(rangeKey);
  const where = cutoff ? { userId, date: { gte: cutoff } } : { userId };

  const txns = await prisma.transaction.findMany({
    where,
    orderBy: { date: "asc" },
  });

  // --- Totals ---
  let incomeUsd = 0, expenseUsd = 0, incomeInr = 0, expenseInr = 0;
  for (const t of txns) {
    if (t.type === "INCOME") { incomeUsd += t.amountUsd; incomeInr += t.amountInr; }
    else { expenseUsd += t.amountUsd; expenseInr += t.amountInr; }
  }

  // --- Category totals (expenses) ---
  const catMap = new Map<string, { usd: number; inr: number }>();
  for (const t of txns) {
    if (t.type !== "EXPENSE") continue;
    const c = catMap.get(t.category) ?? { usd: 0, inr: 0 };
    c.usd += t.amountUsd; c.inr += t.amountInr;
    catMap.set(t.category, c);
  }
  const categories = [...catMap.entries()]
    .map(([category, v]) => ({ category, amountUsd: round(v.usd), amountInr: round(v.inr) }))
    .sort((a, b) => b.amountUsd - a.amountUsd);

  // Top 6 categories become the stacked-chart series; the rest fold into "Other".
  const topCats = categories.slice(0, 6).map((c) => c.category);
  const seriesCats = [
    ...topCats.map((name) => ({ name, hex: categoryColor(name) })),
    ...(categories.length > 6 ? [{ name: "Other", hex: categoryColor("Other") }] : []),
  ];

  // --- Monthly buckets (income/expense + per-category for stacking) ---
  type MonthBucket = {
    key: string; label: string;
    incomeUsd: number; expenseUsd: number; incomeInr: number; expenseInr: number;
    catUsd: Record<string, number>; catInr: Record<string, number>;
  };
  const monthMap = new Map<string, MonthBucket>();
  for (const t of txns) {
    const key = monthKey(t.date);
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        label: new Date(t.date).toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        incomeUsd: 0, expenseUsd: 0, incomeInr: 0, expenseInr: 0, catUsd: {}, catInr: {},
      });
    }
    const m = monthMap.get(key)!;
    if (t.type === "INCOME") { m.incomeUsd += t.amountUsd; m.incomeInr += t.amountInr; }
    else {
      m.expenseUsd += t.amountUsd; m.expenseInr += t.amountInr;
      const bucket = topCats.includes(t.category) ? t.category : "Other";
      m.catUsd[bucket] = (m.catUsd[bucket] ?? 0) + t.amountUsd;
      m.catInr[bucket] = (m.catInr[bucket] ?? 0) + t.amountInr;
    }
  }
  const monthsSorted = [...monthMap.values()].sort((a, b) => a.key.localeCompare(b.key));

  const monthly = monthsSorted.map((m) => ({
    key: m.key, label: m.label,
    incomeUsd: round(m.incomeUsd), expenseUsd: round(m.expenseUsd),
    incomeInr: round(m.incomeInr), expenseInr: round(m.expenseInr),
    netUsd: round(m.incomeUsd - m.expenseUsd),
  }));

  const stackUsd = monthsSorted.map((m) => {
    const row: Record<string, number | string> = { label: m.label };
    for (const c of seriesCats) row[c.name] = round(m.catUsd[c.name] ?? 0);
    return row;
  });
  const stackInr = monthsSorted.map((m) => {
    const row: Record<string, number | string> = { label: m.label };
    for (const c of seriesCats) row[c.name] = round(m.catInr[c.name] ?? 0);
    return row;
  });

  // --- Top merchants (by description, expenses) ---
  const merchMap = new Map<string, { usd: number; inr: number; count: number }>();
  for (const t of txns) {
    if (t.type !== "EXPENSE") continue;
    const m = merchMap.get(t.description) ?? { usd: 0, inr: 0, count: 0 };
    m.usd += t.amountUsd; m.inr += t.amountInr; m.count += 1;
    merchMap.set(t.description, m);
  }
  const topMerchants = [...merchMap.entries()]
    .map(([description, v]) => ({ description, amountUsd: round(v.usd), amountInr: round(v.inr), count: v.count }))
    .sort((a, b) => b.amountUsd - a.amountUsd)
    .slice(0, 6);

  // --- Biggest single expenses ---
  const biggestExpenses = txns
    .filter((t) => t.type === "EXPENSE")
    .sort((a, b) => b.amountUsd - a.amountUsd)
    .slice(0, 6)
    .map((t) => ({
      id: t.id, description: t.description, category: t.category,
      date: t.date.toISOString(), amountUsd: t.amountUsd, amountInr: t.amountInr,
    }));

  // --- Burn rate / projection (always current calendar month) ---
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const dayOfMonth = now.getUTCDate();
  const monthTxns = await prisma.transaction.findMany({
    where: { userId, type: "EXPENSE", date: { gte: monthStart } },
    select: { amountUsd: true, amountInr: true },
  });
  let mUsd = 0, mInr = 0;
  for (const t of monthTxns) { mUsd += t.amountUsd; mInr += t.amountInr; }
  const dailyUsd = dayOfMonth > 0 ? mUsd / dayOfMonth : 0;
  const dailyInr = dayOfMonth > 0 ? mInr / dayOfMonth : 0;
  const burn = {
    spentUsd: round(mUsd), spentInr: round(mInr),
    dailyUsd: round(dailyUsd), dailyInr: round(dailyInr),
    projectedUsd: round(dailyUsd * daysInMonth), projectedInr: round(dailyInr * daysInMonth),
    dayOfMonth, daysInMonth,
  };

  return {
    rangeKey,
    totals: {
      incomeUsd: round(incomeUsd), expenseUsd: round(expenseUsd),
      incomeInr: round(incomeInr), expenseInr: round(expenseInr),
      netUsd: round(incomeUsd - expenseUsd), netInr: round(incomeInr - expenseInr),
    },
    monthly,
    categories,
    stack: { categories: seriesCats, usd: stackUsd, inr: stackInr },
    topMerchants,
    biggestExpenses,
    burn,
    count: txns.length,
  };
}

export type AnalyticsData = Awaited<ReturnType<typeof getAnalyticsData>>;
