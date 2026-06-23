import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Returns the signed-in user's id, or null. */
export async function getUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Returns the full session user, or null. */
export async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

/**
 * For API routes: returns the user id or throws a 401-shaped error object that
 * route handlers convert into a response.
 */
export class Unauthorized extends Error {
  constructor() {
    super("Unauthorized");
  }
}

export async function requireUserId(): Promise<string> {
  const id = await getUserId();
  if (!id) throw new Unauthorized();
  return id;
}

/** Loads the User row (including onboarding flag) for the current session. */
export async function getCurrentUser() {
  const id = await getUserId();
  if (!id) return null;
  return prisma.user.findUnique({ where: { id } });
}
