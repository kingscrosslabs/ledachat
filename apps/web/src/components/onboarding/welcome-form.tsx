"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@adeli-chat/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@adeli-chat/ui/components/card";
import { Input } from "@adeli-chat/ui/components/input";
import { Label } from "@adeli-chat/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@adeli-chat/ui/components/select";
import { Textarea } from "@adeli-chat/ui/components/textarea";
import { completeWelcome, type WelcomeState } from "@/lib/actions";
import { isAiReferralSource, REFERRAL_SOURCES, type ReferralSource } from "@/lib/onboarding-options";

/** The welcome screen's form: first name, last name, how they heard about LedaChat, and for an AI assistant what they asked it. */
export function WelcomeForm({ initial, next }: { initial: { firstName: string; lastName: string }; next: string }) {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(completeWelcome, { errors: {} });
  // Controlled, so a refused submit (React resets forms after an action) keeps what they typed.
  const [values, setValues] = useState({ ...initial, other: "", prompt: "" });
  const [source, setSource] = useState<ReferralSource | null>(null);
  const { errors } = state;

  return (
    <Card>
      <CardHeader>
        <p className="text-xs font-semibold tracking-wider text-link uppercase">Welcome to LedaChat</p>
        <CardTitle className="text-xl">Tell us about yourself</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="first-name" label="First name" error={errors.firstName}>
              <Input id="first-name" name="firstName" autoComplete="given-name" value={values.firstName} onChange={(event) => setValues({ ...values, firstName: event.target.value })} maxLength={100} aria-invalid={Boolean(errors.firstName)} />
            </Field>
            <Field id="last-name" label="Last name" error={errors.lastName}>
              <Input id="last-name" name="lastName" autoComplete="family-name" value={values.lastName} onChange={(event) => setValues({ ...values, lastName: event.target.value })} maxLength={100} aria-invalid={Boolean(errors.lastName)} />
            </Field>
          </div>
          <Field id="referral-source" label="How did you hear about LedaChat?" error={errors.referralSource}>
            <Select name="referralSource" items={REFERRAL_SOURCES} value={source} onValueChange={(value) => setSource(value as ReferralSource | null)}>
              <SelectTrigger id="referral-source" aria-invalid={Boolean(errors.referralSource)}><SelectValue placeholder="Select one" /></SelectTrigger>
              <SelectContent>{REFERRAL_SOURCES.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          {source === "other" ? (
            <Field id="referral-other" label="Where did you hear about us?" error={errors.referralSourceOther}>
              <Input id="referral-other" name="referralSourceOther" value={values.other} onChange={(event) => setValues({ ...values, other: event.target.value })} maxLength={200} autoFocus aria-invalid={Boolean(errors.referralSourceOther)} />
            </Field>
          ) : null}
          {isAiReferralSource(source) ? (
            <Field id="referral-prompt" label="What were you searching for?" error={errors.referralPrompt}>
              <Textarea id="referral-prompt" name="referralPrompt" placeholder="Paste your prompt" value={values.prompt} onChange={(event) => setValues({ ...values, prompt: event.target.value })} maxLength={2000} rows={3} aria-invalid={Boolean(errors.referralPrompt)} />
            </Field>
          ) : null}
          {state.message ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive" role="alert">{state.message}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null}Continue</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
