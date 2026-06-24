import { prisma } from "@/lib/prisma";

// Deterministic offline rate model (~83-85 INR/USD), identical to the seed.
function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}
function rateForDate(d: Date): number {
  const start = Date.UTC(2026, 0, 1);
  const days = (d.getTime() - start) / (1000 * 60 * 60 * 24);
  const drift = 83.0 + Math.min(Math.max(days, 0), 200) * 0.01;
  const noise = (hashStr(dateKey(d)) - 0.5) * 0.6;
  return Math.round((drift + noise) * 100) / 100;
}
function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

type TxnSeed = {
  date: Date;
  description: string;
  category: string;
  type: "EXPENSE" | "INCOME";
  amountUsd: number;
  account: string;
};

/**
 * Populates ~6 months of realistic demo data for a single user so a brand-new
 * account has something to explore. Spans Jan 1 → ~6 months, anchored to a
 * fixed window so it's deterministic.
 */
export async function generateSampleData(userId: string) {
  // Account definitions
  const accountDefs = [
    { name: "Chase Checking", type: "MOBILE_BANKING" },
    { name: "Discover Credit", type: "CREDIT_CARD" },
    { name: "Forex Card", type: "MOBILE_BANKING" },
    { name: "Cash Wallet", type: "CASH" },
  ];
  const accounts: Record<string, string> = {};
  for (const a of accountDefs) {
    const created = await prisma.financeAccount.create({
      data: { ...a, userId },
    });
    accounts[a.name] = created.id;
  }

  const START = new Date(Date.UTC(2026, 0, 1));
  const END = new Date(Date.UTC(2026, 5, 20));
  const txns: TxnSeed[] = [];
  const pick = (seed: string, min: number, max: number) =>
    Math.round((min + hashStr(seed) * (max - min)) * 100) / 100;

  let cursor = new Date(START);
  let month = -1;
  while (cursor <= END) {
    const key = dateKey(cursor);
    const dow = cursor.getUTCDay();
    const dom = cursor.getUTCDate();

    if (cursor.getUTCMonth() !== month) {
      month = cursor.getUTCMonth();
      txns.push({ date: addDays(cursor, 0), description: "Graduate Assistantship Stipend", category: "Income", type: "INCOME", amountUsd: 1850, account: "Chase Checking" });
      txns.push({ date: addDays(cursor, 0), description: "Apartment Rent", category: "Rent", type: "EXPENSE", amountUsd: 820, account: "Chase Checking" });
      txns.push({ date: addDays(cursor, 4), description: "Phone & Internet", category: "Utilities", type: "EXPENSE", amountUsd: pick(key + "util", 55, 80), account: "Discover Credit" });
      txns.push({ date: addDays(cursor, 6), description: "Spotify + iCloud + ChatGPT", category: "Subscriptions", type: "EXPENSE", amountUsd: 32.97, account: "Discover Credit" });
    }
    if ((month === 0 || month === 3) && dom === 10) {
      txns.push({ date: new Date(cursor), description: "Tuition Installment", category: "Tuition", type: "EXPENSE", amountUsd: 4200, account: "Chase Checking" });
    }
    if (dow === 6) {
      txns.push({ date: new Date(cursor), description: hashStr(key) > 0.5 ? "Costco Run" : "Trader Joe's Groceries", category: "Groceries", type: "EXPENSE", amountUsd: pick(key + "groc", 38, 95), account: hashStr(key) > 0.6 ? "Discover Credit" : "Chase Checking" });
    }
    if (dow === 2 || dow === 4) {
      txns.push({ date: new Date(cursor), description: hashStr(key) > 0.5 ? "Campus Cafe" : "Chipotle", category: "Food", type: "EXPENSE", amountUsd: pick(key + "food", 8, 22), account: "Cash Wallet" });
    }
    if (dom === 5 || dom === 19) {
      txns.push({ date: new Date(cursor), description: "Transit Pass Reload", category: "Transport", type: "EXPENSE", amountUsd: 30, account: "Forex Card" });
    }
    const r = hashStr(key + "rand");
    if (r > 0.93) {
      txns.push({ date: new Date(cursor), description: "Amazon Order", category: "Shopping", type: "EXPENSE", amountUsd: pick(key + "shop", 15, 120), account: "Discover Credit" });
    } else if (r > 0.88) {
      txns.push({ date: new Date(cursor), description: "Movie Night", category: "Entertainment", type: "EXPENSE", amountUsd: pick(key + "ent", 12, 45), account: "Cash Wallet" });
    } else if (r > 0.85) {
      txns.push({ date: new Date(cursor), description: "Pharmacy / Copay", category: "Health", type: "EXPENSE", amountUsd: pick(key + "hlth", 10, 60), account: "Discover Credit" });
    }
    cursor = addDays(cursor, 1);
  }
  for (const day of [22, 70, 130, 160]) {
    const d = addDays(START, day);
    if (d <= END) {
      txns.push({ date: d, description: "Freelance Tutoring", category: "Income", type: "INCOME", amountUsd: pick("tutor" + day, 80, 220), account: "Chase Checking" });
    }
  }

  // NOTE: we deliberately do NOT write these simulated rates into the shared
  // ExchangeRate cache — that cache must only ever hold real rates fetched from
  // the provider, otherwise real transactions on these historical dates would
  // pick up fake demo values. The synthetic rate is stored per-transaction only.

  // Bulk-insert the transactions for this user.
  await prisma.transaction.createMany({
    data: txns.map((t) => {
      const rate = rateForDate(t.date);
      return {
        userId,
        date: t.date,
        description: t.description,
        category: t.category,
        type: t.type,
        amountUsd: Math.round(t.amountUsd * 100) / 100,
        amountInr: Math.round(t.amountUsd * rate * 100) / 100,
        exchangeRate: rate,
        accountId: accounts[t.account],
      };
    }),
  });

  return { accounts: accountDefs.length, transactions: txns.length };
}

/** Wipes all of a user's finance data (accounts cascade to transactions). */
export async function clearUserData(userId: string) {
  await prisma.transaction.deleteMany({ where: { userId } });
  await prisma.financeAccount.deleteMany({ where: { userId } });
}
