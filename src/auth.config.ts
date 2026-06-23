import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Edge-safe auth config (no database / Prisma imports) — this is what the
 * middleware uses. The full instance in `auth.ts` extends it with the Prisma
 * adapter and the dev-login provider.
 */
export default {
  trustHost: true,
  pages: { signIn: "/login" },
  providers: [Google],
  session: { strategy: "jwt" },
  callbacks: {
    // Invite-only gate: if ALLOWED_EMAILS is set, only those addresses may
    // sign in with Google. Empty = open to any Google account.
    async signIn({ user, account }) {
      if (account?.provider === "credentials") return true;
      const allow = (process.env.ALLOWED_EMAILS || "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (allow.length === 0) return true;
      return !!user.email && allow.includes(user.email.toLowerCase());
    },
    async jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token?.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
