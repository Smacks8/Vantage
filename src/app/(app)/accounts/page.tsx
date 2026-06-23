import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import {
  AccountsClient,
  type AccountCard,
} from "@/components/accounts/AccountsClient";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  const accounts = await prisma.financeAccount.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      transactions: { select: { type: true, amountUsd: true, amountInr: true } },
    },
  });

  const round = (n: number) => Math.round(n * 100) / 100;

  const cards: AccountCard[] = accounts.map((a) => {
    let usd = 0,
      inr = 0;
    for (const t of a.transactions) {
      const sign = t.type === "INCOME" ? 1 : -1;
      usd += sign * t.amountUsd;
      inr += sign * t.amountInr;
    }
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      txnCount: a.transactions.length,
      balanceUsd: round(usd),
      balanceInr: round(inr),
    };
  });

  return <AccountsClient accounts={cards} />;
}
