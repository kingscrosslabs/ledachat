# Welcome screen: "What were you searching for?" for AI referrals

## Goal

On `/welcome`, "How did you hear about LedaChat?" lists four AI assistants: ChatGPT, Claude, Perplexity and
Gemini. Knowing an assistant sent someone is useful; knowing what they asked it is what tells us which
questions surface LedaChat.

When someone picks one of those four, a textarea appears under the dropdown:

- Label: **What were you searching for?**
- Placeholder: **Paste your prompt**
- Optional. An empty box stores nothing.

What they paste is saved with their onboarding answers and shown in the #dopamine-hits sign-up alert. Every
other source looks and works exactly as today.

Adeli gets the same field in a companion plan
(`~/repos/adeli/plans/2026-12-10-onboarding-ai-search-prompt-plan.md`).

## Out of scope

- Making the prompt required, or asking for it for Google Search, MCP directory or Other.
- Asking users who already finished `/welcome`.
- Sending the prompt to PostHog or Loops, or showing it anywhere in the app.

## Why optional

`/welcome` is the one screen every new user must pass. A required box would add friction, and people who can't
find their prompt would type filler. Most answers will come from people who still have the chat open.

## Data

One new nullable column on `user_onboarding`, migration `0017_onboarding_referral_prompt.sql` (generated with
`yarn db:generate`):

| Column | Type | Notes |
| --- | --- | --- |
| `referral_prompt` | text, null | trimmed, up to 2,000 chars; only when `referral_source` is an AI tool |

No backfill. Existing rows stay null.

## Options

`apps/web/src/lib/onboarding-options.ts`: add `AI_REFERRAL_SOURCES` (`chatgpt`, `claude`, `perplexity`,
`gemini`) below `REFERRAL_SOURCES`, and `isAiReferralSource(value)`. A comment says a new AI slug belongs in
both lists. The form, the schema and the alert all use this one guard.

## Server

- `apps/web/src/lib/db/schema.ts`: add `referralPrompt: text("referral_prompt")` to `userOnboarding` after
  `referralSourceOther`, with a doc comment (what they pasted under "What were you searching for?", only for
  an AI source, null otherwise and for everyone before this).
- `apps/web/src/lib/onboarding.ts`:
  - `onboardingSchema`: add `referralPrompt: z.string().trim().max(2000, "Keep it under 2,000 characters")
    .optional().transform((value) => value || null)`, the same shape as `referralSourceOther`. No required rule.
  - The final `.transform` also sets `referralPrompt: isAiReferralSource(value.referralSource) ?
    value.referralPrompt : null`, so picking ChatGPT, typing, then switching to Reddit stores nothing.
  - `completeOnboarding` already inserts `...input`, so the column is filled with no change there. Pass the
    prompt to `alertSignup` as `searchedFor: input.referralPrompt`.
  - `OnboardingErrors` picks up `referralPrompt` from the schema's input type on its own.
- `apps/web/src/lib/actions.ts`: in `completeWelcome`, pass `referralPrompt: field("referralPrompt")` to
  `parseOnboarding`.
- `apps/web/src/lib/alerts/dopamine.ts`: `signupMessage` and `alertSignup` take an optional `searchedFor`.
  When set, add a section block under "Heard about us" with **Searched for** and the prompt, escaped with
  `escapeSlack`, quoted (`>` per line), and cut to 500 characters with an ellipsis so one alert can't exceed
  Slack's block limit. The full text stays in the database. This is the user's own text, not a commenter's or
  lead's, so it is within the Slack rule in `CLAUDE.md`.
- `apps/web/src/lib/loops.ts`, `apps/web/src/lib/analytics/server.ts`: no change.

## Form

`apps/web/src/components/onboarding/welcome-form.tsx`:

- Keep the prompt in the controlled `values` state (`prompt: ""`), like `other`, so a refused submit keeps it.
- Under the referral `Field`, when `isAiReferralSource(source)`, render a `Field` with id `referral-prompt`,
  label "What were you searching for?", and `Textarea` from `@adeli-chat/ui/components/textarea` with
  `name="referralPrompt"`, placeholder "Paste your prompt", `maxLength={2000}`, `rows={3}`, and `aria-invalid`
  from `errors.referralPrompt`.
- The textarea is only in the DOM for an AI source, so other sources never post it. The server drops it anyway.

Copy: no em dashes (`CLAUDE.md`). Check light and dark, and phone width.

## Tests

`apps/web/src/lib/onboarding.test.ts`:

- `parseOnboarding` with `referralSource: "chatgpt"` and `"  a prompt  "` gives `referralPrompt: "a prompt"`.
- The same prompt with `referralSource: "reddit"` gives null; a blank prompt gives null.
- 2,001 characters gives `errors.referralPrompt`.
- `completeOnboarding` stores the prompt on the row.

`apps/web/src/lib/alerts/dopamine.test.ts`:

- With `searchedFor`, the message has **Searched for** with the text escaped and quoted; 600 characters are cut
  to 500 with an ellipsis.
- Without it, no such block.

Run:

    yarn test
    yarn typecheck
    yarn lint

Manual, on a preview deploy with a new Google account:

1. On `/welcome`, pick Reddit: no textarea. Pick ChatGPT: the textarea appears with "Paste your prompt".
2. Paste a multi-line prompt and continue. The row in `user_onboarding` has it in `referral_prompt`.
3. The #dopamine-hits alert shows **Searched for** with the prompt.
4. Again with Claude and the box empty: `referral_prompt` is null and the alert has no **Searched for**.

## Docs

- `docs/PRD.md` §4 (onboarding): mention the optional prompt box for AI sources.
- `docs/analytics.md`, `docs/email.md`: no change; the prompt goes to neither PostHog nor Loops.
