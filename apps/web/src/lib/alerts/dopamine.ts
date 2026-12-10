import "server-only";

import { and, count, eq, isNotNull, ne } from "drizzle-orm";

import type { Source } from "@/lib/analytics/server";
import { db, schema } from "@/lib/db";
import { referrerDomain, type SignupAttribution } from "@/lib/attribution";
import { escapeSlack, notifySlack, slackContext, slackFields, slackHeadline, slackWebhookUrl, type SlackMessage } from "@/lib/slack";
import type { Automation } from "@adeli-chat/ui/automation/schemas";

import { describeUser } from "./people";

/**
 * Good news for #dopamine-hits (`SLACK_SIGNUP_WEBHOOK_URL`, the same webhook
 * as Adeli's sign-up alerts): a new sign-up, and an automation going live.
 * Best-effort: these return once the message is built and queued, never
 * waiting on Slack, and a failure is logged, never retried.
 */

type SignupDetails = { heardFrom?: string | null; searchedFor?: string | null; attribution?: SignupAttribution | null };

/** The most of a pasted prompt an alert shows; the full text stays in `user_onboarding`. */
const SEARCHED_FOR_LIMIT = 500;

/** Escaped, cut to `SEARCHED_FOR_LIMIT` with an ellipsis, and quoted line by line. */
function quote(text: string): string {
  const cut = text.length > SEARCHED_FOR_LIMIT ? `${text.slice(0, SEARCHED_FOR_LIMIT).trimEnd()}…` : text;
  return escapeSlack(cut).split("\n").map((line) => `>${line}`).join("\n");
}

/**
 * A new user finished the welcome screen (`completeOnboarding`): the name
 * they typed, how they heard about LedaChat, and where they came from (UTMs,
 * referring site, first landing page). Laid out like Adeli's sign-up posts.
 * Their own details only, never a lead's; the referrer is its domain only.
 * `searchedFor` is the prompt they pasted for an AI source, quoted and cut to
 * `SEARCHED_FOR_LIMIT` characters so one alert stays inside Slack's block limit.
 */
export function signupMessage(user: { name: string; email: string }, { heardFrom, searchedFor, attribution }: SignupDetails = {}): SlackMessage {
  const name = escapeSlack(user.name || user.email);
  const utm = (["utm_source", "utm_medium", "utm_campaign"] as const).map((key) => attribution?.[key]).filter(Boolean).map((value) => escapeSlack(value!)).join(" / ");
  const extra = (["utm_term", "utm_content"] as const).map((key) => attribution?.[key] && `${key.slice(4)} ${escapeSlack(attribution[key]!)}`).filter(Boolean).join(", ");
  const referrer = referrerDomain(attribution?.ref);
  return {
    text: `:tada: New LedaChat signup: ${name}`,
    blocks: [
      slackHeadline(`:tada: *New LedaChat signup: ${name}* (${escapeSlack(user.email)})`),
      ...slackFields([["Heard about us", heardFrom ? escapeSlack(heardFrom) : null]]),
      ...(searchedFor ? [slackHeadline(`*Searched for*\n${quote(searchedFor)}`)] : []),
      ...slackContext([
        utm || extra ? `*UTM:* ${[utm, extra && `(${extra})`].filter(Boolean).join(" ")}` : null,
        referrer ? `*Referrer:* ${escapeSlack(referrer)}` : null,
        attribution?.landingPath ? `*Landing page:* ${escapeSlack(attribution.landingPath)}` : null,
      ]),
    ],
  };
}

export async function alertSignup(user: { id: string; name: string; email: string }, details: SignupDetails = {}): Promise<void> {
  void notifySlack("signups", signupMessage(user, details));
}

const TYPE_NAMES: Record<Automation["type"], string> = { comment_to_dm: "Comment to DM", story_reply: "Story Reply" };

function triggerPhrase(automation: Automation): string {
  const { postScope, match, keywords } = automation.trigger;
  const story = automation.type === "story_reply";
  const where = story
    ? postScope === "specific" ? "one story" : "every story"
    : postScope === "next" ? "their next post" : postScope === "any" ? "every post" : "one post";
  const what = match === "any" ? (story ? "any reply" : "any comment") : `${keywords.map((keyword) => keyword.toUpperCase()).join(", ")}`;
  return `${what} on ${where}`;
}

/**
 * An automation just went live (from draft or paused). Never its DM text,
 * which can carry a creator's private links or offers. The first one a user
 * has ever put live gets a line of its own.
 */
export async function alertWentLive(userId: string, automation: Automation, source: Source): Promise<void> {
  if (!slackWebhookUrl("signups")) return;
  try {
    const [{ others }] = await db().select({ others: count() }).from(schema.automations)
      .innerJoin(schema.accounts, eq(schema.automations.accountId, schema.accounts.id))
      .where(and(eq(schema.accounts.userId, userId), isNotNull(schema.automations.liveAt), ne(schema.automations.id, automation.id)));
    const lines = [
      `:rocket: *${await describeUser(userId)} put an automation live*${source === "mcp" ? " via MCP" : ""}`,
      `${escapeSlack(automation.name)}: ${TYPE_NAMES[automation.type]}, ${escapeSlack(triggerPhrase(automation))}`,
      others === 0 ? ":sparkles: First automation!" : null,
    ];
    void notifySlack("signups", lines.filter(Boolean).join("\n"));
  } catch (error) {
    console.warn(`Couldn't build the go-live alert: ${error instanceof Error ? error.message : String(error)}`);
  }
}
