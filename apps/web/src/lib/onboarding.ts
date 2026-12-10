import "server-only";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { alertSignup } from "@/lib/alerts/dopamine";
import { identifyUser, track } from "@/lib/analytics/server";
import { attributionAnalytics, type SignupAttribution } from "@/lib/attribution";
import { db, schema } from "@/lib/db";
import { notifyLoopsOnboarded } from "@/lib/loops";
import { isAiReferralSource, REFERRAL_SOURCE_VALUES, referralSourceLabel } from "@/lib/onboarding-options";

/**
 * The welcome screen (`/welcome`): the one thing a new user does after their
 * first sign-in. Name and "How did you hear about LedaChat?" (plus "What were
 * you searching for?" for an AI assistant), saved once.
 */

export const onboardingSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(100, "Keep it under 100 characters"),
  lastName: z.string().trim().min(1, "Enter your last name").max(100, "Keep it under 100 characters"),
  referralSource: z.enum(REFERRAL_SOURCE_VALUES, { message: "Tell us how you heard about LedaChat" }),
  referralSourceOther: z.string().trim().max(200, "Keep it under 200 characters").optional().transform((value) => value || null),
  /** "What were you searching for?", asked only for an AI source. Optional. */
  referralPrompt: z.string().trim().max(2000, "Keep it under 2,000 characters").optional().transform((value) => value || null),
}).superRefine((value, context) => {
  if (value.referralSource === "other" && !value.referralSourceOther) context.addIssue({ code: "custom", path: ["referralSourceOther"], message: "Tell us where you heard about LedaChat" });
}).transform((value) => ({
  ...value,
  referralSourceOther: value.referralSource === "other" ? value.referralSourceOther : null,
  referralPrompt: isAiReferralSource(value.referralSource) ? value.referralPrompt : null,
}));

export type OnboardingInput = z.output<typeof onboardingSchema>;

/** Field name to message, for the form. */
export type OnboardingErrors = Partial<Record<keyof z.input<typeof onboardingSchema>, string>>;

export function parseOnboarding(input: unknown): { ok: true; value: OnboardingInput } | { ok: false; errors: OnboardingErrors } {
  const parsed = onboardingSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data };
  const errors: OnboardingErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as keyof OnboardingErrors;
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}

/** True once the user finished the welcome screen (or signed up before it existed). */
export async function isOnboarded(userId: string): Promise<boolean> {
  const [row] = await db().select({ userId: schema.userOnboarding.userId }).from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, userId)).limit(1);
  return Boolean(row);
}

/**
 * Saves the answers, with the first-touch `attribution` the sign-in page kept
 * (UTMs, referrer, landing page), and renames the user to what they typed.
 * Only the first call counts: a double submit changes nothing and sends nothing twice.
 */
export async function completeOnboarding(
  user: { id: string; email: string },
  input: OnboardingInput,
  { attribution = null }: { attribution?: SignupAttribution | null } = {},
): Promise<{ firstCompletion: boolean }> {
  const name = `${input.firstName} ${input.lastName}`;
  const firstCompletion = await db().transaction(async (tx) => {
    const [row] = await tx.insert(schema.userOnboarding).values({ userId: user.id, ...input, attribution }).onConflictDoNothing().returning({ userId: schema.userOnboarding.userId });
    if (!row) return false;
    await tx.update(schema.authUser).set({ name, updatedAt: new Date() }).where(eq(schema.authUser.id, user.id));
    return true;
  });
  if (!firstCompletion) return { firstCompletion };

  const analytics = attributionAnalytics(attribution);
  identifyUser(user.id, { email: user.email, name }, analytics.initialTraits);
  track(user.id, "onboarding_completed", { referral_source: input.referralSource, ...analytics.properties });
  void alertSignup({ id: user.id, name, email: user.email }, { heardFrom: referralSourceLabel(input.referralSource, input.referralSourceOther), searchedFor: input.referralPrompt, attribution });
  void notifyLoopsOnboarded(user, { firstName: input.firstName, lastName: input.lastName, referralSource: input.referralSource });
  return { firstCompletion };
}

/** Where to go after `/welcome`: a path on this site, or `/connect`. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/connect";
}
