import { redirect } from "next/navigation";

import { OnboardingLayout } from "@/components/onboarding/onboarding-layout";
import { SignedInAs } from "@/components/onboarding/signed-in-as";
import { WelcomeForm } from "@/components/onboarding/welcome-form";
import { authEnabled } from "@/lib/auth/config";
import { getCurrentUser } from "@/lib/auth/session";
import { splitName } from "@/lib/loops";
import { isOnboarded, safeNext } from "@/lib/onboarding";

export const dynamic = "force-dynamic";

/**
 * The one screen after a new user's first sign-in: name and how they heard
 * about LedaChat (`src/lib/onboarding.ts`). `requireUserPage` sends them here
 * with `?next=` and the form sends them back.
 */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const next = safeNext((await searchParams).next);
  if (!authEnabled() || (await isOnboarded(user.id))) redirect(next);
  const { firstName, lastName } = splitName(user.name);
  return (
    <OnboardingLayout user={user}>
      <WelcomeForm initial={{ firstName, lastName }} next={next} />
      <SignedInAs user={user} />
    </OnboardingLayout>
  );
}
