import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import authConfig from "@/auth.config";

const devLoginEnabled = process.env.AUTH_DEV_LOGIN === "true";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  ...authConfig,
  providers: [
    ...authConfig.providers,
    // Dev-only passwordless login so the app is testable without Google.
    // Never enable AUTH_DEV_LOGIN in production.
    ...(devLoginEnabled
      ? [
          Credentials({
            id: "credentials",
            name: "Dev Login",
            credentials: {
              email: { label: "Email", type: "email" },
              name: { label: "Name", type: "text" },
            },
            async authorize(creds) {
              const email =
                (creds?.email as string)?.trim().toLowerCase() ||
                "dev@local.test";
              const name =
                (creds?.name as string)?.trim() || email.split("@")[0];
              const user = await prisma.user.upsert({
                where: { email },
                update: {},
                create: { email, name },
              });
              return {
                id: user.id,
                email: user.email,
                name: user.name,
                image: user.image,
              };
            },
          }),
        ]
      : []),
  ],
});

export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);
export const devAuthEnabled = devLoginEnabled;
