import { prisma } from "@/lib/prisma";
import { monthKey } from "@/lib/format";

export type AccountWithBalance = {
  id: string;
  name: string;
  type: string;
  txnCount: number;
  balanceUsd: number; // income - expense
  balanceInr: number;
};

export type MonthPoint = {
  key: string; // YYYY-MM
  label: string; // e.g. "Mar"
  incomeUsd: number;
  expenseUsd: number;
  netUsd: number;
  incomeInr: number;
  expenseInr: number;
};

export type CategorySlice = {
  category: string;
  amountUsd: number;
  amountInr: number;
  pct: number;
};

export async function getDashboardData(userId: string) {
  const [txns, accounts, rates] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: "asc" },
    }),
    prisma.financeAccount.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.exchangeRate.findMany({ orderBy: { date: "desc" }, take: 60 }),
  ]);

  const round = (n: number) => Math.round(n * 100) / 100;
  const signed = (t: (typeof txns)[number], field: "amountUsd" | "amountInr") =>
    t.type === "INCOME" ? t[field] : -t[field];

  // Totals
  let incomeUsd = 0,
    expenseUsd = 0,
    incomeInr = 0,
    expenseInr = 0;
  for (const t of txns) {
    if (t.type === "INCOME") {
      incomeUsd += t.amountUsd;
      incomeInr += t.amountInr;
    } else {
      expenseUsd += t.amountUsd;
      expenseInr += t.amountInr;
    }
  }
  const netUsd = incomeUsd - expenseUsd;
  const netInr = incomeInr - expenseInr;
  const savingsRate = incomeUsd > 0 ? (netUsd / incomeUsd) * 100 : 0;

  // Per-account balances
  const accountMap = new Map<string, AccountWithBalance>();
  for (const a of accounts) {
    accountMap.set(a.id, {
      id: a.id,
      name: a.name,
      type: a.type,
      txnCount: 0,
      balanceUsd: 0,
      balanceInr: 0,
    });
  }
  for (const t of txns) {
    const acc = accountMap.get(t.accountId);
    if (!acc) continue;
    acc.txnCount += 1;
    acc.balanceUsd += signed(t, "amountUsd");
    acc.balanceInr += signed(t, "amountInr");
  }
  const accountBalances = [...accountMap.values()].map((a) => ({
    ...a,
    balanceUsd: round(a.balanceUsd),
    balanceInr: round(a.balanceInr),
  }));

  // Monthly series
  const monthMap = new Map<string, MonthPoint>();
  for (const t of txns) {
    const key = monthKey(t.date);
    if (!monthMap.has(key)) {
      const label = new Date(t.date).toLocaleDateString("en-US", {
        month: "short",
      });
      monthMap.set(key, {
        key,
        label,
        incomeUsd: 0,
        expenseUsd: 0,
        netUsd: 0,
        incomeInr: 0,
        expenseInr: 0,
      });
    }
    const m = monthMap.get(key)!;
    if (t.type === "INCOME") {
      m.incomeUsd += t.amountUsd;
      m.incomeInr += t.amountInr;
    } else {
      m.expenseUsd += t.amountUsd;
      m.expenseInr += t.amountInr;
    }
  }
  const monthly = [...monthMap.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => ({
      ...m,
      incomeUsd: round(m.incomeUsd),
      expenseUsd: round(m.expenseUsd),
      incomeInr: round(m.incomeInr),
      expenseInr: round(m.expenseInr),
      netUsd: round(m.incomeUsd - m.expenseUsd),
    }));

  // Category breakdown (expenses only)
  const catMap = new Map<string, { usd: number; inr: number }>();
  for (const t of txns) {
    if (t.type !== "EXPENSE") continue;
    const c = catMap.get(t.category) ?? { usd: 0, inr: 0 };
    c.usd += t.amountUsd;
    c.inr += t.amountInr;
    catMap.set(t.category, c);
  }
  const categories: CategorySlice[] = [...catMap.entries()]
    .map(([category, v]) => ({
      category,
      amountUsd: round(v.usd),
      amountInr: round(v.inr),
      pct: expenseUsd > 0 ? round((v.usd / expenseUsd) * 100) : 0,
    }))
    .sort((a, b) => b.amountUsd - a.amountUsd);

  // Recent transactions (joined with account name)
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const recent = [...txns]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime() ||
        b.createdAt.getTime() - a.createdAt.getTime()
    )
    .slice(0, 8)
    .map((t) => ({
      id: t.id,
      date: t.date.toISOString(),
      description: t.description,
      category: t.category,
      type: t.type,
      amountUsd: t.amountUsd,
      amountInr: t.amountInr,
      accountName: accountName.get(t.accountId) ?? "—",
    }));

  // Rate trend (oldest → newest for charting)
  const rateTrend = [...rates]
    .reverse()
    .map((r) => ({ date: r.date, rate: r.usdToInr }));
  const latestRate = rates[0]?.usdToInr ?? null;
  const prevRate = rates[1]?.usdToInr ?? null;
  const rateChangePct =
    latestRate && prevRate ? ((latestRate - prevRate) / prevRate) * 100 : 0;

  return {
    totals: {
      incomeUsd: round(incomeUsd),
      expenseUsd: round(expenseUsd),
      netUsd: round(netUsd),
      incomeInr: round(incomeInr),
      expenseInr: round(expenseInr),
      netInr: round(netInr),
      savingsRate: round(savingsRate),
    },
    accountBalances,
    monthly,
    categories,
    recent,
    rate: {
      latest: latestRate,
      changePct: round(rateChangePct),
      trend: rateTrend,
    },
    counts: {
      transactions: txns.length,
      accounts: accounts.length,
    },
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
