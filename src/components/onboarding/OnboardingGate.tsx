"use client";

import { useEffect, useState } from "react";
import { OnboardingWalkthrough } from "./OnboardingWalkthrough";

/**
 * Shows the walkthrough automatically on first run (onboardingComplete=false),
 * and can be re-opened anytime by dispatching `window` event "open-onboarding".
 */
export function OnboardingGate({ complete }: { complete: boolean }) {
  const [open, setOpen] = useState(!complete);
  const [firstRun, setFirstRun] = useState(!complete);

  useEffect(() => {
    const reopen = () => {
      setFirstRun(false);
      setOpen(true);
    };
    window.addEventListener("open-onboarding", reopen);
    return () => window.removeEventListener("open-onboarding", reopen);
  }, []);

  if (!open) return null;
  return (
    <OnboardingWalkthrough
      dismissible={!firstRun}
      onDismiss={() => setOpen(false)}
    />
  );
}
