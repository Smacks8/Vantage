import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertUsdToInr } from "@/lib/exchangeRate";
import { getUserId } from "@/lib/auth-helpers";

// PATCH /api/transactions/:id — recomputes INR if amount or date changes.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getUserId();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Scope by userId so users can only touch their own rows.
    const existing = await prisma.transaction.findFirst({
      where: { id: params.id, userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json();
    const nextDate = body.date ? new Date(body.date) : existing.date;
    const nextUsd =
      body.amountUsd !== undefined ? Number(body.amountUsd) : existing.amountUsd;

    if (!Number.isFinite(nextUsd) || nextUsd <= 0) {
      return NextResponse.json(
        { error: "amountUsd must be a positive number" },
        { status: 400 }
      );
    }

    // Only re-fetch the rate when the date or amount actually moves.
    const dateChanged = nextDate.getTime() !== existing.date.getTime();
    const usdChanged = nextUsd !== existing.amountUsd;

    let amountInr = existing.amountInr;
    let exchangeRate = existing.exchangeRate;
    if (dateChanged || usdChanged) {
      const conv = await convertUsdToInr(nextUsd, nextDate);
      amountInr = conv.amountInr;
      exchangeRate = conv.exchangeRate;
    }

    // If moving to a different account, it must also belong to this user.
    if (body.accountId && body.accountId !== existing.accountId) {
      const acc = await prisma.financeAccount.findFirst({
        where: { id: body.accountId, userId },
      });
      if (!acc) {
        return NextResponse.json({ error: "Unknown account" }, { status: 400 });
      }
    }

    const updated = await prisma.transaction.update({
      where: { id: params.id },
      data: {
        date: nextDate,
        description:
          body.description !== undefined
            ? String(body.description).trim()
            : existing.description,
        category: body.category ?? existing.category,
        type: body.type ?? existing.type,
        amountUsd: Math.round(nextUsd * 100) / 100,
        amountInr,
        exchangeRate,
        accountId: body.accountId ?? existing.accountId,
      },
      include: { account: { select: { name: true, type: true } } },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

// DELETE /api/transactions/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getUserId();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // deleteMany with the userId guard = no-op if it isn't theirs.
    const res = await prisma.transaction.deleteMany({
      where: { id: params.id, userId },
    });
    if (res.count === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
