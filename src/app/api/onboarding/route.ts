import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-helpers";
import { generateSampleData, clearUserData } from "@/lib/sampleData";

// POST /api/onboarding  { action: "sample" | "fresh" | "complete" | "reset" }
export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { action } = await req.json().catch(() => ({ action: "" }));

  try {
    switch (action) {
      case "sample": {
        // Only seed if they have no accounts yet, to avoid duplicates.
        const count = await prisma.financeAccount.count({ where: { userId } });
        let result = { accounts: 0, transactions: 0 };
        if (count === 0) result = await generateSampleData(userId);
        await prisma.user.update({
          where: { id: userId },
          data: { onboardingComplete: true },
        });
        return NextResponse.json({ ok: true, ...result });
      }
      case "fresh":
      case "complete": {
        await prisma.user.update({
          where: { id: userId },
          data: { onboardingComplete: true },
        });
        return NextResponse.json({ ok: true });
      }
      case "clear": {
        // Wipes the user's accounts + transactions but keeps them in the app
        // (no walkthrough) — for "I explored the sample, now I want real data".
        await clearUserData(userId);
        return NextResponse.json({ ok: true });
      }
      case "reset": {
        // Clears data and re-opens the walkthrough (handy for demos/testing).
        await clearUserData(userId);
        await prisma.user.update({
          where: { id: userId },
          data: { onboardingComplete: false },
        });
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Onboarding failed" }, { status: 500 });
  }
}
