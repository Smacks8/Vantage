"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe2,
  Wallet,
  ArrowLeftRight,
  RefreshCw,
  Sparkles,
  Rocket,
  ChevronRight,
  ChevronLeft,
  Check,
  Loader2,
  X,
} from "lucide-react";

type Props = {
  onDismiss: () => void;
  /** When true, shows a close button (re-opened tour). First run hides it. */
  dismissible?: boolean;
};

const STEPS = [
  {
    icon: Globe2,
    title: "Welcome to Vantage 🌍",
    body: "Your dual-currency money tracker for studying abroad. Log what you spend in US dollars, and we'll show you exactly what it costs back home in rupees — automatically.",
    points: [],
  },
  {
    icon: ArrowLeftRight,
    title: "How it works",
    body: "Three simple ideas power everything:",
    points: [
      { icon: Wallet, text: "Add your accounts — bank, card, forex card, cash." },
      { icon: ArrowLeftRight, text: "Log each transaction in USD as you spend." },
      { icon: RefreshCw, text: "We fetch that day's USD→INR rate and convert it for you." },
    ],
  },
  {
    icon: Sparkles,
    title: "Your dashboard",
    body: "See income, spending, net savings and your savings rate at a glance — with charts for monthly cash flow, spending by category, and the exchange-rate trend. Flip the $/₹ toggle anytime to view any screen in either currency.",
    points: [],
  },
];

export function OnboardingWalkthrough({ onDismiss, dismissible }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState<null | "sample" | "fresh">(null);

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];
  const Icon = current.icon;

  async function finish(action: "sample" | "fresh") {
    setBusy(action);
    try {
      await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      onDismiss();
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
      <div className="card relative z-10 w-full max-w-lg animate-fade-up overflow-hidden p-0">
        {/* Header band */}
        <div className="relative flex items-center justify-center bg-brand/10 px-6 py-8">
          {dismissible && (
            <button
              onClick={onDismiss}
              className="btn-ghost absolute right-3 top-3 px-2"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          )}
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
            <Icon size={30} />
          </div>
        </div>

        <div className="px-6 py-5">
          {/* Step dots */}
          <div className="mb-4 flex items-center justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? "w-6 bg-brand" : "w-1.5 bg-border"
                }`}
              />
            ))}
          </div>

          <h2 className="text-center text-xl font-semibold text-ink">
            {current.title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-ink-soft">
            {current.body}
          </p>

          {current.points.length > 0 && (
            <div className="mt-4 flex flex-col gap-2.5">
              {current.points.map((p, i) => {
                const PIcon = p.icon;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 px-3.5 py-2.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <PIcon size={16} />
                    </span>
                    <span className="text-sm text-ink-soft">{p.text}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer / actions */}
          <div className="mt-6">
            {!isLast ? (
              <div className="flex items-center justify-between">
                <button
                  className="btn-ghost"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                >
                  <ChevronLeft size={16} /> Back
                </button>
                <button className="btn-primary" onClick={() => setStep((s) => s + 1)}>
                  Next <ChevronRight size={16} />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <p className="text-center text-xs font-medium uppercase tracking-wide text-ink-faint">
                  Choose how to start
                </p>
                <button
                  className="btn-primary w-full"
                  onClick={() => finish("sample")}
                  disabled={busy !== null}
                >
                  {busy === "sample" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  Explore with sample data
                </button>
                <button
                  className="btn-outline w-full"
                  onClick={() => finish("fresh")}
                  disabled={busy !== null}
                >
                  {busy === "fresh" ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Rocket size={16} />
                  )}
                  Start fresh — add my own
                </button>
                <div className="mt-1 flex items-center justify-center gap-1 text-xs text-ink-faint">
                  <Check size={12} /> Sample data is ~6 months you can delete anytime
                </div>
                <button
                  className="btn-ghost mt-1 w-full justify-center text-xs"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  <ChevronLeft size={14} /> Back
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
