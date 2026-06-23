import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "@/auth.config";

// Edge-safe NextAuth instance (no Prisma) purely for reading the session JWT
// in middleware.
const { auth } = NextAuth(authConfig);

const PUBLIC_PREFIXES = ["/login", "/api/auth"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth?.user;
  const isPublic = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));

  // Bounce unauthenticated users to /login (preserving where they were going).
  if (!isLoggedIn && !isPublic) {
    const url = new URL("/login", req.nextUrl.origin);
    if (pathname !== "/") url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  // Already logged in? Skip the login page.
  if (isLoggedIn && pathname.startsWith("/login")) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  // Run on everything except Next internals, the manifest, the service worker,
  // and static assets.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.png$).*)",
  ],
};
