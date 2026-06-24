import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth-helpers";
import { materializeDueRecurring } from "@/lib/recurring";

// POST /api/recurring/run — manually process any due recurring rules for the
// current user (also runs automatically on dashboard load).
export async function POST() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const created = await materializeDueRecurring(userId);
  return NextResponse.json({ ok: true, created });
}
