import Link from "next/link";
import { Sparkles } from "lucide-react";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth-helpers";
import { getDashboardData } from "@/lib/queries";
import { materializeDueRecurring } from "@/lib/recurring";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  // Create any transactions due from recurring rules (cheap no-op when none).
  await materializeDueRecurring(userId).catch(() => {});

  const data = await getDashboardData(userId);

  if (data.counts.transactions === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Sparkles size={26} />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-ink">
          Let&apos;s add your first transaction
        </h1>
        <p className="mt-1 max-w-sm text-sm text-ink-soft">
          Log spending in USD and we&apos;ll show the INR equivalent
          automatically. Create an account first, then add a transaction.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link href="/accounts" className="btn-outline">
            Add an account
          </Link>
          <Link href="/transactions" className="btn-primary">
            Add a transaction
          </Link>
        </div>
      </div>
    );
  }

  return <DashboardClient data={data} />;
}
