import { prisma } from "@/lib/prisma";

// Frankfurter serves the ECB's official daily reference rates (free, no key,
// genuinely historical). NOTE: the old api.frankfurter.app host now 301s to
// api.frankfurter.dev/v1 — point straight at the current host.
const BASE_URL =
  process.env.EXCHANGE_RATE_BASE_URL ?? "https://api.frankfurter.dev/v1";

// A sane fallback used only if the network provider is unreachable AND we have
// no cached rate anywhere near the requested date. Keeps the app usable offline.
const FALLBACK_RATE = 94.0;

/** Normalize any Date / ISO string to a "YYYY-MM-DD" key (UTC). */
export function toDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return d.toISOString().slice(0, 10);
}

type FrankfurterResponse = {
  amount: number;
  base: string;
  date: string; // the actual date the rate is for (may be earlier on weekends/holidays)
  rates: { INR?: number };
};

/**
 * Resolve the USD→INR rate for a given date, caching the result in the
 * ExchangeRate table so each calendar day is fetched at most once.
 *
 * Frankfurter returns the most recent business-day rate for weekends/holidays,
 * which is exactly the behaviour we want for a daily-granularity tracker.
 */
export async function getUsdToInrRate(date: Date | string): Promise<number> {
  const requestedKey = toDateKey(date);

  // Never request a future date — providers reject it. Clamp to today.
  const todayKey = toDateKey(new Date());
  const key = requestedKey > todayKey ? todayKey : requestedKey;

  // 1. Cache hit
  const cached = await prisma.exchangeRate.findUnique({ where: { date: key } });
  if (cached) return cached.usdToInr;

  // 2. Fetch from provider
  try {
    const url = `${BASE_URL}/${key}?from=USD&to=INR`;
    const res = await fetch(url, {
      // Rates for past dates never change, so cache aggressively at the fetch
      // layer too.
      next: { revalidate: 60 * 60 * 12 },
    });

    if (res.ok) {
      const data = (await res.json()) as FrankfurterResponse;
      const rate = data.rates?.INR;
      if (typeof rate === "number" && rate > 0) {
        await prisma.exchangeRate.upsert({
          where: { date: key },
          create: { date: key, usdToInr: rate },
          update: { usdToInr: rate },
        });
        return rate;
      }
    }
  } catch {
    // fall through to the resilient fallback below
  }

  // 3. Resilience: reuse the most recent cached rate we already have, if any.
  const nearest = await prisma.exchangeRate.findFirst({
    orderBy: { date: "desc" },
  });
  if (nearest) return nearest.usdToInr;

  return FALLBACK_RATE;
}

/** Convenience: convert a USD amount on a given date to INR. */
export async function convertUsdToInr(
  amountUsd: number,
  date: Date | string
): Promise<{ amountInr: number; exchangeRate: number }> {
  const exchangeRate = await getUsdToInrRate(date);
  return {
    exchangeRate,
    amountInr: Math.round(amountUsd * exchangeRate * 100) / 100,
  };
}
