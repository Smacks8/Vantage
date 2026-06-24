import { Suspense } from "react";
import { Globe2 } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const googleEnabled = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );
  const devEnabled = process.env.AUTH_DEV_LOGIN === "true";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      {/* ambient brand glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand/25 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
            <Globe2 size={28} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
            Vantage
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Track your spending abroad in USD — see it in INR. Sign in to
            continue.
          </p>
        </div>
        <div className="card p-5">
          <Suspense fallback={<div className="h-12" />}>
            <LoginForm googleEnabled={googleEnabled} devEnabled={devEnabled} />
          </Suspense>
        </div>
        <p className="mt-4 text-center text-xs text-ink-faint">
          Dual-currency finance tracker for international students
        </p>
      </div>
    </div>
  );
}
