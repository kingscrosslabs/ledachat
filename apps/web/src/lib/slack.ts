import "server-only";

import { after } from "next/server";

/**
 * Slack incoming webhooks for the team's own alerts, the same ones Adeli
 * posts to. Optional: an unset variable sends nothing. Alerts may name the
 * LedaChat user (name, email, Instagram handle), never a commenter or lead.
 */
export type SlackChannel = "billing" | "signups";

const VARIABLES: Record<SlackChannel, string> = {
  billing: "SLACK_BILLING_ALERT_WEBHOOK_URL",
  signups: "SLACK_SIGNUP_WEBHOOK_URL",
};

export function slackWebhookUrl(channel: SlackChannel): string | null {
  return process.env[VARIABLES[channel]]?.trim() || null;
}

/** Escapes the three characters Slack's mrkdwn treats as markup. */
export function escapeSlack(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type MrkdwnText = { type: "mrkdwn"; text: string };

/** The Block Kit blocks the alerts use (the same as Adeli's). */
export type SlackBlock =
  | { type: "section"; text: MrkdwnText }
  | { type: "section"; fields: MrkdwnText[] }
  | { type: "context"; elements: MrkdwnText[] };

/** `text` is the notification preview and the fallback for clients without blocks; `blocks` is what the channel shows. */
export type SlackMessage = { text: string; blocks?: SlackBlock[] };

/** Slack's limits: 10 fields per section, 10 elements per context block. */
const MAX_PER_BLOCK = 10;

const mrkdwn = (text: string): MrkdwnText => ({ type: "mrkdwn", text });

function chunk<T>(items: T[]): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += MAX_PER_BLOCK) chunks.push(items.slice(index, index + MAX_PER_BLOCK));
  return chunks;
}

/** A line of normal-size mrkdwn: the alert's headline. */
export const slackHeadline = (text: string): SlackBlock => ({ type: "section", text: mrkdwn(text) });

/** A two-column grid of labelled values, Slack's nearest thing to a table. Pairs without a value are left out. */
export function slackFields(pairs: [label: string, value: string | null | undefined][]): SlackBlock[] {
  const fields = pairs.filter(([, value]) => value).map(([label, value]) => mrkdwn(`*${label}*\n${value}`));
  return chunk(fields).map((group) => ({ type: "section", fields: group }));
}

/** Small grey text for secondary details. Empty parts are left out. */
export function slackContext(parts: (string | null | undefined | false)[]): SlackBlock[] {
  const elements = parts.filter((part): part is string => Boolean(part)).map(mrkdwn);
  return chunk(elements).map((group) => ({ type: "context", elements: group }));
}

/** Every mrkdwn string in a message, one per line: for logs and tests. */
export function slackMessagePlainText(message: SlackMessage): string {
  if (!message.blocks?.length) return message.text;
  return message.blocks.flatMap((block) => ("text" in block ? [block.text.text] : "fields" in block ? block.fields.map((field) => field.text) : block.elements.map((element) => element.text))).join("\n");
}

/** Posts a message (plain `text` or blocks) and waits for Slack. False when the channel has no webhook; throws when Slack refuses. */
export async function postSlack(channel: SlackChannel, message: string | SlackMessage): Promise<boolean> {
  const url = slackWebhookUrl(channel);
  if (!url) {
    console.warn(`Slack alert not sent: ${VARIABLES[channel]} is not set`);
    return false;
  }
  const body = typeof message === "string" ? { text: message } : message;
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Slack answered ${response.status}`);
  return true;
}

/**
 * Posts a message after the response, never throwing and never retried. The
 * returned promise settles when Slack answers; callers needn't await it.
 */
export function notifySlack(channel: SlackChannel, message: string | SlackMessage): Promise<void> {
  if (!slackWebhookUrl(channel)) return Promise.resolve();
  const sending = postSlack(channel, message).then(() => undefined, (error: unknown) => console.warn(`Couldn't post a Slack alert: ${error instanceof Error ? error.message : String(error)}`));
  try {
    after(sending);
  } catch {
    // Outside a request (tests, background work): it finishes on its own.
  }
  return sending;
}
