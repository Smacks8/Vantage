import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import { computeFirstRun } from "@/lib/recurring";

// PATCH /api/recurring/:id — update a rule (recomputes next run if the
// schedule changed).
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.recurringRule.findFirst({
    where: { id: params.id, userId },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const b = await req.json().catch(() => ({}));

  // If account is changing, verify ownership.
  if (b.accountId && b.accountId !== existing.accountId) {
    const acc = await prisma.financeAccount.findFirst({ where: { id: b.accountId, userId } });
    if (!acc) return NextResponse.json({ error: "Unknown account" }, { status: 400 });
  }

  const frequency = b.frequency ?? existing.frequency;
  const dayOfMonth =
    b.dayOfMonth !== undefined ? Math.min(28, Math.max(1, Number(b.dayOfMonth))) : existing.dayOfMonth;
  const weekday =
    b.weekday !== undefined ? Math.min(6, Math.max(0, Number(b.weekday))) : existing.weekday;

  const scheduleChanged =
    frequency !== existing.frequency ||
    dayOfMonth !== existing.dayOfMonth ||
    weekday !== existing.weekday;

  const amt = b.amountUsd !== undefined ? Number(b.amountUsd) : existing.amountUsd;
  if (!Number.isFinite(amt) || amt <= 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }

  const updated = await prisma.recurringRule.update({
    where: { id: params.id },
    data: {
      description: b.description !== undefined ? String(b.description).trim() : existing.description,
      category: b.category ?? existing.category,
      type: b.type ?? existing.type,
      amountUsd: Math.round(amt * 100) / 100,
      accountId: b.accountId ?? existing.accountId,
      frequency,
      dayOfMonth,
      weekday,
      active: b.active !== undefined ? Boolean(b.active) : existing.active,
      ...(scheduleChanged
        ? { nextRunDate: computeFirstRun({ frequency, dayOfMonth, weekday }) }
        : {}),
    },
    include: { account: { select: { name: true } } },
  });
  return NextResponse.json(updated);
}

// DELETE /api/recurring/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const res = await prisma.recurringRule.deleteMany({ where: { id: params.id, userId } });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
