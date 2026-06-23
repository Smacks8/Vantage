import { NextRequest, NextResponse } from "next/server";
import { getUsdToInrRate, toDateKey } from "@/lib/exchangeRate";
import { getUserId } from "@/lib/auth-helpers";

// GET /api/exchange-rate?date=YYYY-MM-DD — used by the transaction form to
// preview the INR equivalent live as you type.
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dateParam = req.nextUrl.searchParams.get("date");
  const date = dateParam ? new Date(dateParam) : new Date();
  if (isNaN(date.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }
  const rate = await getUsdToInrRate(date);
  return NextResponse.json({ date: toDateKey(date), usdToInr: rate });
}
