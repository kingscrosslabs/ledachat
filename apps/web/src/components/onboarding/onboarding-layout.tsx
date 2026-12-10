import { Check } from "lucide-react";

import { PostHogIdentify } from "@/components/analytics/posthog-identify";
import type { CurrentUser } from "@/lib/auth/session";
import { Wordmark } from "@adeli-chat/ui/brand/wordmark";
import { cn } from "@adeli-chat/ui/lib/utils";

const STEPS = [
  { id: "account", label: "Instagram account" },
  { id: "agent", label: "Connect your AI Agent" },
  { id: "automation", label: "First automation" },
] as const;

export type OnboardingStep = (typeof STEPS)[number]["id"];

/** The onboarding checklist shown on /connect (PRD §4). */
export function OnboardingChecklist({ current }: { current: OnboardingStep }) {
  const currentIndex = STEPS.findIndex((step) => step.id === current);
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Setup progress">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step.id} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            {index > 0 ? <span aria-hidden className={cn("h-px w-4 sm:w-8", done || active ? "bg-primary" : "bg-border")} /> : null}
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                done && "bg-primary text-primary-foreground",
                active && "bg-secondary text-secondary-foreground ring-2 ring-primary",
                !done && !active && "bg-muted text-muted-foreground",
              )}
            >
              {done ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className={cn("hidden whitespace-nowrap sm:inline", active ? "font-medium text-foreground" : "text-muted-foreground")}>{step.label}</span>
            <span className="sr-only">{done ? "(done)" : active ? "(current)" : "(next)"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** The onboarding page shell. Without `step` (the welcome screen), no checklist. */
export function OnboardingLayout({ step, user, children }: { step?: OnboardingStep; user: CurrentUser; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-muted px-4 py-8 sm:py-14">
      <PostHogIdentify user={{ id: user.id, email: user.email, name: user.name }} />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        <div className="flex flex-col items-start gap-5 ">
          <Wordmark />
          {step ? <OnboardingChecklist current={step} /> : null}
        </div>
        {children}
      </div>
    </main>
  );
}
