import { prisma } from "@/lib/prisma";
import { convertUsdToInr } from "@/lib/exchangeRate";

// All date math is done in UTC to stay consistent with how transactions are
// stored (midnight UTC).

function atUtcMidnight(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function todayUtc(): Date {
  return atUtcMidnight(new Date());
}

function clampDay(day: number): number {
  return Math.min(28, Math.max(1, Math.round(day)));
}

/** First occurrence on/after `from` for a monthly rule on `day` (1-28). */
function firstMonthly(from: Date, day: number): Date {
  const d = clampDay(day);
  let candidate = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), d));
  if (candidate < from) {
    candidate = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, d));
  }
  return candidate;
}

/** First occurrence on/after `from` for a weekly rule on `weekday` (0=Sun). */
function firstWeekly(from: Date, weekday: number): Date {
  const w = ((Math.round(weekday) % 7) + 7) % 7;
  const delta = (w - from.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + delta));
}

/** Compute the first run date (on/after today) for a new/edited rule. */
export function computeFirstRun(rule: {
  frequency: string;
  dayOfMonth: number;
  weekday: number;
}): Date {
  const from = todayUtc();
  return rule.frequency === "WEEKLY"
    ? firstWeekly(from, rule.weekday)
    : firstMonthly(from, rule.dayOfMonth);
}

function advance(date: Date, rule: { frequency: string; dayOfMonth: number }): Date {
  if (rule.frequency === "WEEKLY") {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 7));
  }
  // monthly — keep the same (clamped) day next month
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, clampDay(rule.dayOfMonth)));
}

/**
 * Create any transactions that recurring rules are "due" for, up to today.
 * Idempotent and safe to call on page load — when nothing is due it's a single
 * cheap query. Capped per rule so a long-dormant rule can't spin forever.
 */
export async function materializeDueRecurring(userId: string): Promise<number> {
  const today = todayUtc();
  const dueRules = await prisma.recurringRule.findMany({
    where: { userId, active: true, nextRunDate: { lte: today } },
  });

  let created = 0;
  for (const rule of dueRules) {
    let runDate = atUtcMidnight(rule.nextRunDate);
    let guard = 0;
    const toCreate: { date: Date }[] = [];
    while (runDate <= today && guard < 60) {
      toCreate.push({ date: runDate });
      runDate = advance(runDate, rule);
      guard++;
    }
    if (toCreate.length === 0) continue;

    for (const occ of toCreate) {
      const { amountInr, exchangeRate } = await convertUsdToInr(rule.amountUsd, occ.date);
      await prisma.transaction.create({
        data: {
          userId,
          date: occ.date,
          description: rule.description,
          category: rule.category,
          type: rule.type,
          amountUsd: rule.amountUsd,
          amountInr,
          exchangeRate,
          accountId: rule.accountId,
        },
      });
      created++;
    }

    await prisma.recurringRule.update({
      where: { id: rule.id },
      data: {
        lastRunDate: toCreate[toCreate.length - 1].date,
        nextRunDate: runDate,
      },
    });
  }
  return created;
}
