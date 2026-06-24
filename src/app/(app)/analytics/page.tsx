import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth-helpers";
import { getAnalyticsData, RANGES } from "@/lib/analytics";
import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: { range?: string };
}) {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  const rangeKey = RANGES.some((r) => r.key === searchParams.range)
    ? searchParams.range!
    : "6m";

  const data = await getAnalyticsData(userId, rangeKey);
  return <AnalyticsClient data={data} />;
}
