import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";

// GET /api/budgets — raw budgets for the user
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const budgets = await prisma.budget.findMany({ where: { userId } });
  return NextResponse.json(budgets);
}

// PUT /api/budgets  { category, amountUsd }  — upserts (set or update) a budget.
// amountUsd <= 0 removes the budget.
export async function PUT(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { category, amountUsd } = await req.json().catch(() => ({}));
  if (!category || typeof category !== "string") {
    return NextResponse.json({ error: "category required" }, { status: 400 });
  }
  const amt = Number(amountUsd);
  if (!Number.isFinite(amt)) {
    return NextResponse.json({ error: "amountUsd must be a number" }, { status: 400 });
  }

  if (amt <= 0) {
    await prisma.budget.deleteMany({ where: { userId, category } });
    return NextResponse.json({ ok: true, removed: true });
  }

  const budget = await prisma.budget.upsert({
    where: { userId_category: { userId, category } },
    create: { userId, category, amountUsd: Math.round(amt * 100) / 100 },
    update: { amountUsd: Math.round(amt * 100) / 100 },
  });
  return NextResponse.json(budget);
}

// DELETE /api/budgets?category=Food
export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const category = req.nextUrl.searchParams.get("category");
  if (!category) return NextResponse.json({ error: "category required" }, { status: 400 });
  await prisma.budget.deleteMany({ where: { userId, category } });
  return NextResponse.json({ ok: true });
}
