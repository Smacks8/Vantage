"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, FlaskConical, ShieldCheck } from "lucide-react";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export function LoginForm({
  googleEnabled,
  devEnabled,
}: {
  googleEnabled: boolean;
  devEnabled: boolean;
}) {
  const params = useSearchParams();
  const callbackUrl = params.get("from") || "/";
  const [loading, setLoading] = useState<null | "google" | "dev">(null);
  const [devOpen, setDevOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");

  function google() {
    setLoading("google");
    signIn("google", { callbackUrl });
  }
  function dev(e: React.FormEvent) {
    e.preventDefault();
    setLoading("dev");
    signIn("credentials", {
      email: email || "dev@local.test",
      name: name || undefined,
      callbackUrl,
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {googleEnabled ? (
        <button
          className="btn-outline w-full justify-center py-3 text-base"
          onClick={google}
          disabled={loading !== null}
        >
          {loading === "google" ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          Continue with Google
        </button>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-surface-2 px-4 py-3 text-center text-sm text-ink-soft">
          Google sign-in isn&apos;t configured yet. Set{" "}
          <code className="text-xs">AUTH_GOOGLE_ID</code> /{" "}
          <code className="text-xs">AUTH_GOOGLE_SECRET</code> to enable it.
        </div>
      )}

      {devEnabled && (
        <div className="mt-1">
          {!devOpen ? (
            <button
              className="btn-ghost w-full justify-center text-xs"
              onClick={() => setDevOpen(true)}
            >
              <FlaskConical size={14} /> Dev login (no Google)
            </button>
          ) : (
            <form
              onSubmit={dev}
              className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-2 p-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-faint">
                <FlaskConical size={13} /> Dev login — local testing only
              </div>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className="input"
                placeholder="Display name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button
                className="btn-primary w-full"
                type="submit"
                disabled={loading !== null}
              >
                {loading === "dev" && <Loader2 size={16} className="animate-spin" />}
                Sign in
              </button>
            </form>
          )}
        </div>
      )}

      <div className="mt-1 flex items-center justify-center gap-1.5 text-xs text-ink-faint">
        <ShieldCheck size={13} /> Invite-only · your data is private to your account
      </div>
    </div>
  );
}
