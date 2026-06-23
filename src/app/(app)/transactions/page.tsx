import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import {
  TransactionsClient,
  type TxnRow,
} from "@/components/transactions/TransactionsClient";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  const [txns, accounts] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { account: { select: { name: true, type: true } } },
    }),
    prisma.financeAccount.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const rows: TxnRow[] = txns.map((t) => ({
    id: t.id,
    date: t.date.toISOString(),
    description: t.description,
    category: t.category,
    type: t.type,
    amountUsd: t.amountUsd,
    amountInr: t.amountInr,
    exchangeRate: t.exchangeRate,
    accountId: t.accountId,
    account: t.account,
  }));

  return (
    <TransactionsClient
      transactions={rows}
      accounts={accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }))}
    />
  );
}
