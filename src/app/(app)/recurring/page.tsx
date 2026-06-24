import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import { RecurringClient, type RuleRow } from "@/components/recurring/RecurringClient";

export const dynamic = "force-dynamic";

export default async function RecurringPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  const [rules, accounts] = await Promise.all([
    prisma.recurringRule.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { account: { select: { name: true } } },
    }),
    prisma.financeAccount.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
  ]);

  const rows: RuleRow[] = rules.map((r) => ({
    id: r.id,
    description: r.description,
    category: r.category,
    type: r.type,
    amountUsd: r.amountUsd,
    accountId: r.accountId,
    frequency: r.frequency,
    dayOfMonth: r.dayOfMonth,
    weekday: r.weekday,
    active: r.active,
    nextRunDate: r.nextRunDate.toISOString(),
    account: r.account,
  }));

  return (
    <RecurringClient
      rules={rows}
      accounts={accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }))}
    />
  );
}
