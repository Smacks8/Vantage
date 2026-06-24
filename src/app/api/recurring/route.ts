import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import { computeFirstRun } from "@/lib/recurring";

// GET /api/recurring — the user's recurring rules (with account names)
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rules = await prisma.recurringRule.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { account: { select: { name: true } } },
  });
  return NextResponse.json(rules);
}

// POST /api/recurring — create a rule
export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = await req.json();
    const amt = Number(b.amountUsd);
    if (!b.description || !b.category || !b.accountId || !Number.isFinite(amt) || amt <= 0) {
      return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
    }
    const type = b.type === "INCOME" ? "INCOME" : "EXPENSE";
    const frequency = b.frequency === "WEEKLY" ? "WEEKLY" : "MONTHLY";
    const dayOfMonth = Math.min(28, Math.max(1, Number(b.dayOfMonth) || 1));
    const weekday = Math.min(6, Math.max(0, Number(b.weekday) || 1));

    // Account must belong to the user.
    const account = await prisma.financeAccount.findFirst({
      where: { id: b.accountId, userId },
    });
    if (!account) return NextResponse.json({ error: "Unknown account" }, { status: 400 });

    const nextRunDate = computeFirstRun({ frequency, dayOfMonth, weekday });

    const rule = await prisma.recurringRule.create({
      data: {
        userId,
        description: String(b.description).trim(),
        category: b.category,
        type,
        amountUsd: Math.round(amt * 100) / 100,
        accountId: b.accountId,
        frequency,
        dayOfMonth,
        weekday,
        active: b.active !== false,
        nextRunDate,
      },
      include: { account: { select: { name: true } } },
    });
    return NextResponse.json(rule, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create rule" }, { status: 500 });
  }
}
