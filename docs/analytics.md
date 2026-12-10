# Analytics

The web app (`apps/web`) sends product analytics to PostHog. The landing page has no PostHog. It's optional: without `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` nothing is sent (local development logs a reminder in the console). Self-hosters can leave it empty.

The hosted app also syncs a read-only picture of its users, accounts and automations into the same PostHog project; see [posthog-warehouse.md](posthog-warehouse.md).

Set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST` and `NEXT_PUBLIC_POSTHOG_UI_HOST` in `apps/web/.env.local` and the app's Vercel project.

`NEXT_PUBLIC_` values are built into the page, so redeploy after changing them. Browser events go through `/ingest` on the app's domain (rewrites in `apps/web/next.config.ts`), so ad blockers don't drop them.

## Google Tag Manager

Both apps load Google Tag Manager on every page when `GTM_ID` (`GTM-XXXXXXX`) is set: in the app's Vercel project for app pages, and in the landing page's Vercel project for the marketing site. Empty means no tag, so self-hosters get nothing. The tag is `packages/ui/src/analytics/google-tag.tsx`, rendered in each root layout. The landing page is static, so redeploy after changing it.

## How it's wired

- Browser: `apps/web/src/instrumentation-client.ts` starts PostHog (pageviews, page leave, autocapture, exceptions).
- Click events from markup: any element with `data-ph-event="name"` sends that event when clicked, with its other `data-ph-*` attributes as properties (`data-ph-for-mcp="true"` becomes `for_mcp: "true"`).
- Server: `apps/web/src/lib/analytics/server.ts` (`track`, `identifyUser`, `trackError`). Events are keyed by the LedaChat user id, the same id `<PostHogIdentify>` uses in the browser, so both land on one person. The sign-in page resets PostHog, so the next person on that browser starts fresh.
- Never put commenters' or leads' details (usernames, message text, emails) in event properties. Only ids, counts and outcomes.

## App events

Automation events have `automation_id` and `source`: `app` (the UI) or `mcp` (an AI agent).

| Event | Where | Properties |
| --- | --- | --- |
| `sign_in_started` | Browser, sign-in button | `for_mcp` |
| `user_signed_up` | Server, first Google sign-in | `provider` |
| `onboarding_completed` | Server, `/welcome` | `referral_source` (a slug from `apps/web/src/lib/onboarding-options.ts`), plus first-touch `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `referrer_domain`, `landing_path` when known |
| `instagram_connect_started` / `instagram_connect_failed` | Browser, `/connect` | `method` (`instagram_login`, `facebook_login`), `source` (`mcp` when opened from an agent's link, else `app`), `auto` on start (started on load from the link), plus `status` on failure |
| `instagram_account_connected` | Server | `reconnected`, `source` (`mcp` from an agent's link, else `app`) |
| `instagram_account_disconnected` | Server | |
| `account_deleted` | Server, Settings > Delete account | |
| `automation_created` | Server | `automation_type` |
| `automation_saved` / `automation_save_rejected` | Server | `reason`, `invalid_fields` on rejection |
| `automation_went_live` | Server | `automation_type`, `post_scope`, `trigger_match`, `keyword_count`, `comment_reply_enabled`, `email_capture_enabled`, `follow_gate_enabled`, `final_dm_buttons` |
| `automation_go_live_rejected` | Server | `reason` (`invalid`, `conflict`, `limit`, `error`) |
| `automation_paused`, `automation_duplicated`, `automation_deleted`, `automation_runs_reset` | Server | |
| `leads_exported` | Server | `lead_count` |
| `audience_viewed` | Server, `/audience` | `people`, plus `automation_id` when filtered to one automation |
| `audience_exported` | Server, Audience Export CSV | `people`, plus `automation_id` when filtered to one automation |
| `run_retried` | Server, Retry on a failed person in the Audience (app or MCP) | `ok` (false when Instagram refused again) |
| `earlier_comments_sent` / `earlier_comments_rejected` | Server, Message earlier comments (app or MCP) | `people` (sent to now), `matched`, `complete`; `reason` (`pro`) on rejection |
| `agent_setup_opened` | Browser, Connect to AI Agent | `agent` |
| `api_token_created` / `api_token_revoked` | Server | `read_only`, `expiry` |
| `mcp_oauth_consent_allowed` / `mcp_oauth_consent_denied` | Server | `allow_write` |
| `mcp_app_disconnected` | Server | |
| `mcp_tool_called` | Server, every MCP tool call | `tool`, `write`, `ok` |
| `mcp_connect_prompted` | Server, `connect_instagram` made a one-time link | `method` (`choose` when the user picks on the page, or `instagram`, `facebook`), `elicitation` (true when the client was prompted with URL elicitation, false when the link went in the result) |
| `mcp_connect_link_opened` | Server, a one-time link was opened (`/connect/start/<code>`) | `method` (`instagram`, `facebook`, `none`) |
| `checkout_started` | Server, Upgrade to Pro | `source` |
| `billing_portal_opened` | Server, Manage billing (or Upgrade when already subscribed) | `source` (`manage`, `upgrade`) |
| `subscription_started` / `subscription_ended` | Server, Stripe webhook | `status` |
| `subscription_cancel_scheduled` | Server, Stripe webhook | |

The automation runtime (`src/lib/runtime/handle.ts`) records each run's steps on the workspace owner, which gives the Comment to DM funnel:

| Event | Properties |
| --- | --- |
| `automation_triggered` | `trigger` (`comment`, `earlier_comment`, `story_reply`), `post_scope`, `trigger_match` |
| `comment_reply_sent` | |
| `opening_dm_sent` | |
| `dm_button_tapped` | `email_capture_enabled`, `follow_gate_enabled`, `source` (`webhook`, or `recovered` when the missed-tap check found it) |
| `follow_gate_sent` | `recheck` (true when they tapped but do not follow yet) |
| `email_requested` | |
| `invalid_email_received` | |
| `lead_captured` | |
| `final_dm_sent` | `buttons` |
| `missed_tap_recovered` | `step` (`opening`, `follow`), `check` (1 to 3): a tap Instagram sent no webhook for, found in the conversation |
| `missed_tap_check_exhausted` | `step`: three checks found no tap |
| `send_retried` | `step` (`opening_dm`, `follow_gate`, `email_request`, `final_dm`), `error_code`: a DM tried again after a temporary error |
| `automation_step_failed` | `step` (`comment_reply`, `opening_dm`, `follow_gate`, `email_request`, `email_retry`, `final_dm`, `branding`), `error_code` |

Webhook handling errors go to PostHog error tracking (`trackError`), with `adeli_event_type`.

## Sign-up attribution (UTMs)

First touch wins. The landing page saves the visitor's first page (`landing_path`), any `utm_*` and the external
referrer in localStorage (`apps/landing-page/src/lib/attribution.ts`) and adds them to every link into the app,
including "Start free" (which goes to `/sign-in`). A signed-out visitor sent to `/sign-in` keeps the query
(`apps/web/src/proxy.ts`). The sign-in page keeps them in the `ledachat_attribution` cookie for 30 days, never
overwriting one (`apps/web/src/lib/attribution.ts`). Finishing `/welcome` stores them in
`user_onboarding.attribution`, adds them to `onboarding_completed`, sets `first_touch_*` person properties once,
puts them in the #dopamine-hits sign-up message, and deletes the cookie. Only the referrer's domain goes to PostHog
and Slack, never its full URL.
