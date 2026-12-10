import { readFileSync } from "node:fs";
import path from "node:path";

import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db, schema } from "@/lib/db";
import { slackMessagePlainText, type SlackMessage } from "@/lib/slack";

import { resetDatabase, seedUser } from "../../test/db-helpers";

import { completeOnboarding, isOnboarded, parseOnboarding, safeNext } from "./onboarding";

const USER = { id: "user_1", email: "user_1@example.com" };
const SLACK = "https://hooks.slack.com/services/dopamine";

function fakeFetch() {
  const posted: Array<{ url: string; body: Record<string, unknown>; shown: string }> = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const body = JSON.parse(await request.text()) as Record<string, unknown>;
    posted.push({ url: request.url, body, shown: request.url.includes("hooks.slack.com") ? slackMessagePlainText(body as SlackMessage) : "" });
    return new Response("ok");
  }));
  return posted;
}

function valid(overrides: Record<string, unknown> = {}) {
  const parsed = parseOnboarding({ firstName: " Ada ", lastName: "Lovelace", referralSource: "reddit", ...overrides });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.value;
}

beforeEach(async () => {
  await resetDatabase();
  await seedUser(USER.id);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("parseOnboarding", () => {
  it("asks for every field", () => {
    expect(parseOnboarding({ firstName: " ", lastName: "", referralSource: undefined })).toEqual({
      ok: false,
      errors: { firstName: "Enter your first name", lastName: "Enter your last name", referralSource: "Tell us how you heard about LedaChat" },
    });
  });

  it("asks where when the source is Other, and keeps that text only for Other", () => {
    expect(parseOnboarding({ firstName: "Ada", lastName: "L", referralSource: "other", referralSourceOther: " " })).toEqual({
      ok: false,
      errors: { referralSourceOther: "Tell us where you heard about LedaChat" },
    });
    expect(valid({ referralSource: "other", referralSourceOther: "A podcast" }).referralSourceOther).toBe("A podcast");
    expect(valid({ referralSourceOther: "ignored" }).referralSourceOther).toBeNull();
  });

  it("keeps the pasted prompt, trimmed, only for an AI source", () => {
    expect(valid({ referralSource: "chatgpt", referralPrompt: "  a prompt  " }).referralPrompt).toBe("a prompt");
    expect(valid({ referralSource: "reddit", referralPrompt: "a prompt" }).referralPrompt).toBeNull();
    expect(valid({ referralSource: "claude", referralPrompt: "   " }).referralPrompt).toBeNull();
    expect(valid({ referralSource: "gemini" }).referralPrompt).toBeNull();
  });

  it("refuses a prompt over 2,000 characters", () => {
    expect(parseOnboarding({ firstName: "Ada", lastName: "L", referralSource: "perplexity", referralPrompt: "a".repeat(2001) })).toEqual({
      ok: false,
      errors: { referralPrompt: "Keep it under 2,000 characters" },
    });
  });

  it("refuses a source that isn't on the list", () => {
    expect(parseOnboarding({ firstName: "Ada", lastName: "L", referralSource: "fax" }).ok).toBe(false);
  });
});

describe("completeOnboarding", () => {
  it("saves the answers once, renames the user and announces it in Slack", async () => {
    vi.stubEnv("SLACK_SIGNUP_WEBHOOK_URL", SLACK);
    const posted = fakeFetch();
    expect(await isOnboarded(USER.id)).toBe(false);

    expect(await completeOnboarding(USER, valid())).toEqual({ firstCompletion: true });
    expect(await isOnboarded(USER.id)).toBe(true);
    const [row] = await db().select().from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, USER.id));
    expect(row).toMatchObject({ firstName: "Ada", lastName: "Lovelace", referralSource: "reddit", referralSourceOther: null, referralPrompt: null });
    const [user] = await db().select().from(schema.authUser).where(eq(schema.authUser.id, USER.id));
    expect(user.name).toBe("Ada Lovelace");
    await vi.waitFor(() => expect(posted.map((post) => post.shown)).toEqual([":tada: *New LedaChat signup: Ada Lovelace* (user_1@example.com)\n*Heard about us*\nReddit"]));

    expect(await completeOnboarding(USER, valid({ firstName: "Someone", referralSource: "x" }))).toEqual({ firstCompletion: false });
    const [again] = await db().select().from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, USER.id));
    expect(again.referralSource).toBe("reddit");
    expect(posted).toHaveLength(1);
  });

  it("stores the first-touch attribution and adds where they came from to the Slack message", async () => {
    vi.stubEnv("SLACK_SIGNUP_WEBHOOK_URL", SLACK);
    const posted = fakeFetch();
    const attribution = { utm_source: "reddit", utm_medium: "social", utm_campaign: "launch", utm_content: "post_1", ref: "https://www.reddit.com/r/x?secret=1", landingPath: "/blog/manychat-alternative" };
    await completeOnboarding(USER, valid(), { attribution });
    const [row] = await db().select().from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, USER.id));
    expect(row.attribution).toEqual(attribution);
    await vi.waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0].shown).toBe([
      ":tada: *New LedaChat signup: Ada Lovelace* (user_1@example.com)",
      "*Heard about us*\nReddit",
      "*UTM:* reddit / social / launch (content post_1)",
      "*Referrer:* reddit.com",
      "*Landing page:* /blog/manychat-alternative",
    ].join("\n"));
  });

  it("stores the prompt they pasted and shows it in the Slack message", async () => {
    vi.stubEnv("SLACK_SIGNUP_WEBHOOK_URL", SLACK);
    const posted = fakeFetch();
    await completeOnboarding(USER, valid({ referralSource: "chatgpt", referralPrompt: "open source ManyChat alternative\nfor Instagram" }));
    const [row] = await db().select().from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, USER.id));
    expect(row.referralPrompt).toBe("open source ManyChat alternative\nfor Instagram");
    await vi.waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0].shown).toBe(":tada: *New LedaChat signup: Ada Lovelace* (user_1@example.com)\n*Heard about us*\nChatGPT\n*Searched for*\n>open source ManyChat alternative\n>for Instagram");
  });

  it("stores no attribution when there was none", async () => {
    fakeFetch();
    await completeOnboarding(USER, valid());
    const [row] = await db().select().from(schema.userOnboarding).where(eq(schema.userOnboarding.userId, USER.id));
    expect(row.attribution).toBeNull();
  });

  it("puts the typed name and source on the Loops contact", async () => {
    vi.stubEnv("LOOPS_API_KEY", "loops_test_key");
    const posted = fakeFetch();
    await completeOnboarding(USER, valid());
    await vi.waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0].body).toEqual({ eventName: "onboarded", email: USER.email, userId: USER.id, firstName: "Ada", lastName: "Lovelace", referralSource: "reddit" });
  });

  it("still saves when Slack and Loops are down", async () => {
    vi.stubEnv("SLACK_SIGNUP_WEBHOOK_URL", SLACK);
    vi.stubEnv("LOOPS_API_KEY", "loops_test_key");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(await completeOnboarding(USER, valid())).toEqual({ firstCompletion: true });
    expect(await isOnboarded(USER.id)).toBe(true);
  });
});

describe("the backfill migration", () => {
  it("marks users who signed up before the welcome screen as done, splitting their name", async () => {
    await db().update(schema.authUser).set({ name: "Grace Brewster Hopper" }).where(eq(schema.authUser.id, USER.id));
    await seedUser("user_2");
    await db().update(schema.authUser).set({ name: "Cher" }).where(eq(schema.authUser.id, "user_2"));
    const migration = readFileSync(path.join(process.cwd(), "drizzle/0016_user_onboarding.sql"), "utf8");
    const backfill = migration.split("--> statement-breakpoint").find((statement) => statement.includes("INSERT INTO"))!;
    await db().execute(sql.raw(backfill));
    const rows = await db().select().from(schema.userOnboarding).orderBy(schema.userOnboarding.userId);
    expect(rows.map(({ userId, firstName, lastName, referralSource }) => ({ userId, firstName, lastName, referralSource }))).toEqual([
      { userId: "user_1", firstName: "Grace", lastName: "Brewster Hopper", referralSource: null },
      { userId: "user_2", firstName: "Cher", lastName: "", referralSource: null },
    ]);
  });
});

describe("safeNext", () => {
  it("only follows paths on this site", () => {
    expect(safeNext("/connect?via=mcp")).toBe("/connect?via=mcp");
    expect(safeNext("//evil.example")).toBe("/connect");
    expect(safeNext("/\\evil.example")).toBe("/connect");
    expect(safeNext("https://evil.example")).toBe("/connect");
    expect(safeNext(undefined)).toBe("/connect");
  });
});
