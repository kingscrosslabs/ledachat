# Welcome screen: name and "How did you hear about us?"

## Goal

The first time someone signs in, they see one screen before anything else:

- First name (prefilled from Google)
- Last name (prefilled from Google)
- How did you hear about LedaChat? (dropdown, required; "Other" shows a text box)

One button, "Continue", saves it and sends them on to where they were going (normally `/connect`, the existing
Instagram step). They never see the screen again.

Modelled on Adeli's step 1 (`~/repos/adeli/apps/web/components/onboarding/onboarding-form.tsx`,
`lib/onboarding.ts`, `lib/onboarding-options.ts`), with everything else cut: no company, website, audience
step, stepper or step transitions.

## Out of scope

- Any second step, or asking users who already signed up.
- Editing these answers later in Settings.
- Changing the existing `/connect` checklist (Instagram account, AI agent, first automation).

## Data

New table `user_onboarding` (migration `0016_user_onboarding.sql`), one row per user, written once:

| Column | Type | Notes |
| --- | --- | --- |
| `user_id` | text PK, FK `auth_user.id` on delete cascade | |
| `first_name` | text, not null | trimmed, 1 to 100 chars |
| `last_name` | text, not null | trimmed, 1 to 100 chars |
| `referral_source` | text, null | a slug from `REFERRAL_SOURCES`; null only for backfilled rows |
| `referral_source_other` | text, null | only when `referral_source = 'other'` |
| `completed_at` | timestamptz, not null | |

A separate table rather than columns on `user_settings`, which is about the Adeli profile and plan.

**Existing users are not asked.** The migration inserts a row for every existing `auth_user`
(`first_name`/`last_name` from splitting `name` at the first space, `referral_source` null,
`completed_at = now()`), so only people who sign up after the deploy see the screen.

On save, also set `auth_user.name` to `"<first> <last>"` so the sidebar, Slack and Loops use the name they typed.

## Options

`apps/web/src/lib/onboarding-options.ts`, copied from Adeli's list (slugs are stored; add, never rename):

ChatGPT, Claude, Perplexity, Gemini, Google Search, Friend / word of mouth, Instagram, TikTok, YouTube,
X / Twitter, Reddit, LinkedIn, Newsletter / blog, Other.

Worth adding for LedaChat: "MCP directory / agent" (`mcp_directory`), since some sign-ups come through the MCP
registry. Decide before shipping.

## Server

`apps/web/src/lib/onboarding.ts`:

- `onboardingSchema` (zod, strict): `firstName`, `lastName`, `referralSource` (enum of the slugs),
  `referralSourceOther` (required when `other`, max 200). Error copy: "Enter your first name",
  "Enter your last name", "Tell us how you heard about LedaChat", "Tell us where you heard about LedaChat".
- `isOnboarded(userId)`: one primary-key lookup.
- `completeOnboarding(userId, input)`: in one transaction, insert the row (`onConflictDoNothing`, so a double
  submit is harmless) and update `auth_user.name`. Returns `firstCompletion` so side effects run once.

A Server Action `completeOnboardingAction(formData)` in `apps/web/src/lib/actions.ts` (the app's existing
pattern, no new API route): `requireUserId()`, validate, `completeOnboarding`, then the side effects below,
then `redirect(next)`. Field errors come back to the form through `useActionState`.

## Gate

`requireOnboardedUserPage()` in `apps/web/src/lib/auth/session.ts`: `requireUserPage()`, then if login is on and
`isOnboarded` is false, `redirect("/welcome?next=<current path>")`. Used by:

- `src/app/(app)/layout.tsx` (automations, settings, everything in the app)
- `src/app/connect/page.tsx`, `connect/agent/page.tsx`, `connect/automation/page.tsx`

Not gated, on purpose:

- `/consent` and `/connect/start/<code>`: an agent connecting over MCP should finish without a detour. Those
  users see the welcome screen the first time they open the app itself.
- Local mode (login off): the `local` user is never asked.

`next` is only honoured when it is a same-site path (starts with `/`, not `//`); otherwise `/connect`.

The page already knows the path through the layout or page that calls the gate, so each caller passes it
(for example `requireOnboardedUserPage("/connect")`); no middleware change.

## Page

`apps/web/src/app/welcome/page.tsx` (outside `(app)`, so no sidebar):

- `requireUserPage()`; if already onboarded, `redirect(next)`.
- Prefill names with `splitName(user.name)` from `src/lib/loops.ts` (move it to a shared helper if it reads
  better).
- Layout: the same shell as `OnboardingLayout` (muted background, `Wordmark`, centred column) but without the
  checklist. Add a `checklist={false}` prop, or a small `WelcomeLayout`, rather than a copy.
- One `Card`: eyebrow "Welcome to LedaChat", title "Tell us about yourself", the three fields, "Continue".

`apps/web/src/components/onboarding/welcome-form.tsx` (client): `Input`, `Label`, `Button` from
`@adeli-chat/ui`; errors under each field in `text-destructive`; button disabled with a spinner while pending.

**Dropdown:** `packages/ui` has no Select yet. Add `packages/ui/src/components/select.tsx`, the shadcn Select
built on `@base-ui/react/select` (already a dependency), styled with the existing tokens like `input.tsx`.
Light theme default, check dark too. (Fallback if that grows: a native `<select>` styled like `Input`.)

## Side effects (never block or fail the save)

- **PostHog:** `track(userId, "onboarding_completed", { referral_source })` and `identifyUser` with the new name.
  Add the event to `docs/analytics.md`.
- **Slack:** move `alertSignup` from the `user.create.after` hook to onboarding completion, so the #dopamine-hits
  message has the typed name and the source:
  `:tada: *New LedaChat signup: Ada Lovelace* (ada@example.com) · Heard about us: Reddit`.
  It is the user's own data, not a lead's, so this is within the Slack rule. Trade-off: someone who signs in
  and closes the tab is no longer announced, and MCP-only sign-ups are announced when they first open the app.
  If that matters, keep the sign-up alert and skip Slack here.
- **Loops:** leave the `signup` event at sign-up (the welcome email should not wait). On completion, send an
  `onboarded` event with `firstName`, `lastName`, `referralSource` as contact properties so the contact has
  the real name. Update `docs/email.md`.

## Tests

`apps/web/src/lib/onboarding.test.ts` (in-memory PGlite, fake `fetch`):

- Valid input saves the row, renames `auth_user`, returns `firstCompletion: true`; a second call returns false
  and changes nothing.
- Missing names, missing source, `other` without text: field errors.
- `referralSourceOther` is dropped unless the source is `other`.
- Slack message includes the source; a failing Slack or Loops does not fail the save.
- `isOnboarded` false for a new user, true after completing.
- The backfill migration marks existing users onboarded (seed a user before migrating, or test the SQL
  directly).

Manual: sign in with a new Google account on a preview deploy, check the screen, the redirect to `/connect`,
the Slack message, and that an existing account goes straight to automations.

## Docs

- `docs/PRD.md` §4 (onboarding): add the welcome screen before "Instagram account".
- `docs/analytics.md`, `docs/email.md` as above.
- No em dashes in any copy.

## Files

New: `drizzle/0016_user_onboarding.sql` (+ `meta`), `src/lib/onboarding.ts`, `src/lib/onboarding-options.ts`,
`src/lib/onboarding.test.ts`, `src/app/welcome/page.tsx`, `src/components/onboarding/welcome-form.tsx`,
`packages/ui/src/components/select.tsx`.

Changed: `src/lib/db/schema.ts`, `src/lib/actions.ts`, `src/lib/auth/session.ts`, `src/lib/auth/server.ts`
(Slack call moves out), `src/lib/alerts/dopamine.ts` (+ test), `src/lib/loops.ts`,
`src/app/(app)/layout.tsx`, the three `src/app/connect/*` pages,
`src/components/onboarding/onboarding-layout.tsx`, docs.

## Open questions

1. Add an "MCP directory / agent" option?
2. Slack: move the sign-up alert to completion (one richer message) or keep it at sign-up?
3. Should agents' users (MCP consent flow) be asked at all, or only people who sign in on the website?
