import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth-helpers";
import { getBudgetData } from "@/lib/budgets";
import { BudgetsClient } from "@/components/budgets/BudgetsClient";

export const dynamic = "force-dynamic";

export default async function BudgetsPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");
  const data = await getBudgetData(userId);
  return <BudgetsClient data={data} />;
}
