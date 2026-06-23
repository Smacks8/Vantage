import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertUsdToInr } from "@/lib/exchangeRate";
import { getUserId } from "@/lib/auth-helpers";

// GET /api/transactions?type=&category=&accountId=&q=&limit=
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const where: Record<string, unknown> = { userId };
  const type = sp.get("type");
  const category = sp.get("category");
  const accountId = sp.get("accountId");
  const q = sp.get("q");

  if (type && type !== "ALL") where.type = type;
  if (category && category !== "ALL") where.category = category;
  if (accountId && accountId !== "ALL") where.accountId = accountId;
  if (q) where.description = { contains: q };

  const limit = Number(sp.get("limit") ?? 0);

  const txns = await prisma.transaction.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: { account: { select: { name: true, type: true } } },
    ...(limit > 0 ? { take: limit } : {}),
  });

  return NextResponse.json(txns);
}

// POST /api/transactions
export async function POST(req: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { date, description, category, type, amountUsd, accountId } = body;

    if (!date || !description || !category || !type || !accountId) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }
    const usd = Number(amountUsd);
    if (!Number.isFinite(usd) || usd <= 0) {
      return NextResponse.json(
        { error: "amountUsd must be a positive number" },
        { status: 400 }
      );
    }
    if (type !== "INCOME" && type !== "EXPENSE") {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }

    // Account must exist AND belong to this user.
    const account = await prisma.financeAccount.findFirst({
      where: { id: accountId, userId },
    });
    if (!account) {
      return NextResponse.json({ error: "Unknown account" }, { status: 400 });
    }

    const txnDate = new Date(date);
    const { amountInr, exchangeRate } = await convertUsdToInr(usd, txnDate);

    const created = await prisma.transaction.create({
      data: {
        userId,
        date: txnDate,
        description: String(description).trim(),
        category,
        type,
        amountUsd: Math.round(usd * 100) / 100,
        amountInr,
        exchangeRate,
        accountId,
      },
      include: { account: { select: { name: true, type: true } } },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
