"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { deleteUserAccount } from "@/lib/account";
import { listInstagramAccounts } from "@/lib/adeli/instagram";
import { renameLocalProfile as renameProfile } from "@/lib/adeli/profile";
import { AdeliError } from "@/lib/adeli/types";
import { trackWentLive } from "@/lib/analytics/automations";
import { ATTRIBUTION_COOKIE, parseAttributionCookie } from "@/lib/attribution";
import { listContactRuns, type ContactRun, type RunStage } from "@/lib/audience";
import { track, type Source } from "@/lib/analytics/server";
import { authEnabled, googleCredentials } from "@/lib/auth/config";
import { auth } from "@/lib/auth/server";
import { getCurrentUser, requireUserId, SignedOutError } from "@/lib/auth/session";
import * as billing from "@/lib/billing/checkout";
import { billingEnabled } from "@/lib/billing/config";
import { getBillingCustomer } from "@/lib/billing/state";
import { automationTypeSchema, type AutomationContent } from "@adeli-chat/ui/automation/schemas";
import * as service from "@/lib/automations/service";
import { pauseLive, requireAccount, ServiceError, type ActionResult } from "@/lib/automations/service";
import { db, schema } from "@/lib/db";
import { disconnectApp } from "@/lib/mcp/connections";
import { submitConsent } from "@/lib/mcp/consent";
import { createToken, revealToken, revokeToken, TOKEN_EXPIRY_OPTIONS, type TokenExpiry } from "@/lib/mcp/tokens";
import { completeOnboarding, parseOnboarding, safeNext, type OnboardingErrors } from "@/lib/onboarding";
import { ensureAdeliWebhook } from "@/lib/runtime/webhook-registration";

/**
 * Every write the UI makes, as Server Actions backed by the database. Server
 * Actions are public endpoints, so each one resolves the signed-in user first
 * (`guard`, `requireUserId`) and only touches that user's data: their Adeli
 * profile, and automations reached through their own Instagram account.
 */

export type { ActionResult };

/** A problem the user can fix, shown to them as is. */
class ActionError extends ServiceError {}

async function guard<T>(run: (userId: string) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await run(await requireUserId());
  } catch (error) {
    if (error instanceof ServiceError || error instanceof AdeliError || error instanceof SignedOutError) return { ok: false, reason: "error", message: error.message };
    throw error;
  }
}

function done<T extends object>(value: T = {} as T): ActionResult<T> {
  revalidatePath("/", "layout");
  return { ok: true, ...value };
}

/** A service result: refreshes pages when it worked. */
function settled(result: ActionResult): ActionResult {
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** Why a save or Go Live was refused, as event properties. */
function rejection(result: ActionResult): Record<string, string | number> {
  if (result.ok) return {};
  return result.reason === "invalid" ? { reason: "invalid", invalid_fields: result.count } : { reason: result.reason };
}

/**
 * Starts Google sign-in and sends the browser to Google. When sign-in is part
 * of an OAuth request (Claude connecting to `/mcp`), the form carries the
 * signed `oauth_query`, and Better Auth resumes that request after Google.
 */
export async function signInWithGoogle(form?: FormData): Promise<void> {
  if (!googleCredentials()) throw new Error("Google sign-in isn't configured on this server.");
  const oauthQuery = form?.get("oauth_query");
  const body = { provider: "google", callbackURL: "/automations", errorCallbackURL: "/sign-in", ...(typeof oauthQuery === "string" && oauthQuery ? { oauth_query: oauthQuery } : {}) };
  const result = await auth().api.signInSocial({ body, headers: await headers() });
  if (!result.url) throw new Error("Google sign-in didn't return a URL.");
  redirect(result.url);
}

export type WelcomeState = { errors: OnboardingErrors; message?: string };

/**
 * The welcome screen's "Continue": saves the signed-in user's name and how
 * they heard about LedaChat, then goes on to `next` (`/connect` by default).
 */
export async function completeWelcome(_previous: WelcomeState, form: FormData): Promise<WelcomeState> {
  const user = await getCurrentUser();
  if (!user) return { errors: {}, message: "Your session ended. Sign in again." };
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : undefined;
  };
  const parsed = parseOnboarding({
    firstName: field("firstName") ?? "",
    lastName: field("lastName") ?? "",
    referralSource: field("referralSource") || undefined,
    referralSourceOther: field("referralSourceOther"),
    referralPrompt: field("referralPrompt"),
  });
  if (!parsed.ok) return { errors: parsed.errors };
  // First-touch UTMs, referrer and landing page, kept by the sign-in page until now.
  const jar = await cookies();
  const attribution = parseAttributionCookie(jar.get(ATTRIBUTION_COOKIE)?.value);
  await completeOnboarding(user, parsed.value, { attribution });
  jar.delete(ATTRIBUTION_COOKIE);
  revalidatePath("/", "layout");
  redirect(safeNext(field("next")));
}

export async function signOut(): Promise<void> {
  if (authEnabled()) await auth().api.signOut({ headers: await headers() }).catch(() => undefined);
  redirect("/sign-in");
}

/**
 * Deletes the signed-in user's account and everything LedaChat keeps for
 * them, then signs them out. Refused while Instagram is connected or Pro is
 * active (`deleteUserAccount`). Signing up again starts a new account.
 */
export async function deleteAccount(): Promise<ActionResult> {
  const result = await guard(async (userId) => {
    if (!authEnabled()) throw new ActionError("Deleting your account needs sign-in, which is off on this server.");
    const user = await getCurrentUser();
    if (!user) throw new SignedOutError();
    await deleteUserAccount(user);
    track(userId, "account_deleted");
    return { ok: true };
  });
  if (!result.ok) return result;
  // The session row went with the user; this clears the cookie.
  await auth().api.signOut({ headers: await headers() }).catch(() => undefined);
  redirect("/sign-in");
}

/**
 * "Upgrade to Pro": Stripe Checkout, or the Customer Portal when the user
 * already pays. The payer is the signed-in user, never anyone the browser names.
 */
export async function startCheckout(): Promise<ActionResult<{ url: string }>> {
  return guard(async (userId) => {
    if (!billingEnabled()) throw new ActionError("Billing isn't set up on this server.");
    const user = await getCurrentUser();
    if (!user) throw new SignedOutError();
    const opened = await billing.startCheckout({ userId, email: user.email, name: user.name }).catch((error: unknown) => {
      console.error(`Couldn't start checkout: ${error instanceof Error ? error.message : String(error)}`);
      throw new ActionError("Couldn't open checkout. Try again in a moment.");
    });
    track(userId, opened.kind === "checkout" ? "checkout_started" : "billing_portal_opened", { source: "upgrade" });
    return { ok: true, url: opened.url };
  });
}

/** "Manage billing": a Customer Portal session for the signed-in user. */
export async function openBillingPortal(): Promise<ActionResult<{ url: string }>> {
  return guard(async (userId) => {
    if (!billingEnabled()) throw new ActionError("Billing isn't set up on this server.");
    const customer = await getBillingCustomer(userId);
    if (!customer) throw new ActionError("You don't have a subscription yet.");
    const url = await billing.openPortal(customer.stripeCustomerId).catch((error: unknown) => {
      console.error(`Couldn't open the billing portal: ${error instanceof Error ? error.message : String(error)}`);
      throw new ActionError("Couldn't open billing. Try again in a moment.");
    });
    track(userId, "billing_portal_opened", { source: "manage" });
    return { ok: true, url };
  });
}

/** Local development only: renames the local user's Adeli profile. `renameLocalProfile` refuses any other user. */
export async function renameLocalProfile(name: string): Promise<ActionResult<{ profileName: string }>> {
  return guard(async (userId) => {
    if (authEnabled()) throw new ActionError("Renaming the profile is only for local development.");
    const profile = await renameProfile(userId, String(name));
    return done({ profileName: profile.name });
  });
}

/**
 * Saves the account chosen or just connected on `/connect`, after checking
 * it's on the user's own Adeli profile, and registers their webhook.
 * `source` is "mcp" when `/connect` was opened from an agent's link.
 */
export async function connectAccount(adeliAccountId: string, source: Source = "app"): Promise<ActionResult<{ handle: string }>> {
  return guard(async (userId) => {
    const account = (await listInstagramAccounts(userId)).find((item) => item.accountId === adeliAccountId);
    if (!account) throw new ActionError("That Instagram account isn't connected to your profile. Refresh and try again.");
    if (account.connectionStatus !== "connected") throw new ActionError("Instagram needs you to connect this account again. Click Connect Instagram.");
    const now = new Date();
    const values = {
      adeliProfileId: account.profileId ?? "",
      igUserId: account.providerId || null,
      handle: account.displayIdentifier,
      displayName: account.displayName,
      status: "connected" as const,
      updatedAt: now,
    };
    let reconnected = false;
    await db().transaction(async (tx) => {
      // Reconnecting in Adeli gives the same Instagram account a new Adeli id. Keep its row, so its automations and runs follow.
      const [same] = values.igUserId
        ? await tx.select({ id: schema.accounts.id }).from(schema.accounts).where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.igUserId, values.igUserId))).limit(1)
        : [];
      reconnected = Boolean(same);
      const [row] = same
        ? await tx.update(schema.accounts).set({ adeliAccountId, ...values }).where(eq(schema.accounts.id, same.id)).returning({ id: schema.accounts.id })
        : await tx.insert(schema.accounts).values({ userId, adeliAccountId, ...values })
          .onConflictDoUpdate({ target: [schema.accounts.userId, schema.accounts.adeliAccountId], set: values })
          .returning({ id: schema.accounts.id });
      // One account per user at a time. Live automations on their old one can't run any more.
      const others = tx.select({ id: schema.accounts.id }).from(schema.accounts).where(and(eq(schema.accounts.userId, userId), ne(schema.accounts.id, row.id)));
      await tx.update(schema.accounts).set({ status: "disconnected", updatedAt: now }).where(and(inArray(schema.accounts.id, others), eq(schema.accounts.status, "connected")));
      await tx.update(schema.automations).set({ status: "paused", updatedAt: now }).where(and(inArray(schema.automations.accountId, others), eq(schema.automations.status, "live")));
    });
    // Comments on the account only reach LedaChat through the user's webhook.
    await ensureAdeliWebhook(userId).catch((error: unknown) => console.warn(`Couldn't register the Adeli webhook: ${error instanceof Error ? error.message : String(error)}`));
    track(userId, "instagram_account_connected", { reconnected, source: source === "mcp" ? "mcp" : "app" });
    return done({ handle: account.displayIdentifier });
  });
}

/** Removes the account from LedaChat (not from Adeli) and pauses its live automations. */
export async function disconnectAccount(): Promise<ActionResult> {
  return guard(async (userId) => {
    const account = await requireAccount(userId);
    await pauseLive(account.id);
    await db().update(schema.accounts).set({ status: "disconnected", updatedAt: new Date() }).where(eq(schema.accounts.id, account.id));
    track(userId, "instagram_account_disconnected");
    return done();
  });
}

export async function createFirstAutomation(): Promise<ActionResult<{ id: string }>> {
  return guard(async (userId) => done(await service.createFirstAutomation(userId)));
}

export async function createAutomation(type: unknown = "comment_to_dm"): Promise<ActionResult<{ id: string }>> {
  return guard(async (userId) => {
    const parsed = automationTypeSchema.safeParse(type);
    if (!parsed.success) throw new ServiceError("That kind of automation isn't available yet.");
    const created = await service.createAutomation(userId, {}, parsed.data);
    track(userId, "automation_created", { automation_id: created.id, automation_type: parsed.data, source: "app" });
    return done(created);
  });
}

/** Saves the editor. Saving a live automation applies at once, so it must pass Go Live checks (D4). */
export async function saveAutomation(id: string, input: AutomationContent): Promise<ActionResult> {
  return guard(async (userId) => {
    const result = await service.saveAutomation(userId, id, input);
    track(userId, result.ok ? "automation_saved" : "automation_save_rejected", { automation_id: id, source: "app", ...rejection(result) });
    return settled(result);
  });
}

/** Saves `input` when given (the editor), then goes live. */
export async function goLive(id: string, input?: AutomationContent): Promise<ActionResult> {
  return guard(async (userId) => {
    const result = await service.goLive(userId, id, input);
    if (result.ok) await trackWentLive(userId, id, "app");
    else track(userId, "automation_go_live_rejected", { automation_id: id, source: "app", ...rejection(result) });
    return settled(result);
  });
}

export async function pauseAutomation(id: string): Promise<ActionResult> {
  return guard(async (userId) => {
    await service.pauseAutomation(userId, id);
    track(userId, "automation_paused", { automation_id: id, source: "app" });
    return done();
  });
}

export async function duplicateAutomation(id: string): Promise<ActionResult<{ id: string }>> {
  return guard(async (userId) => {
    const copy = await service.duplicateAutomation(userId, id);
    track(userId, "automation_duplicated", { automation_id: copy.id, original_automation_id: id, source: "app" });
    return done(copy);
  });
}

export async function deleteAutomation(id: string): Promise<ActionResult> {
  return guard(async (userId) => {
    await service.deleteAutomation(userId, id);
    track(userId, "automation_deleted", { automation_id: id, source: "app" });
    return done();
  });
}

/**
 * Forgets everyone this automation has messaged, so the same people can
 * trigger it again. Handy when testing with one account. Clears its stats too.
 */
export async function resetRuns(id: string): Promise<ActionResult<{ count: number }>> {
  return guard(async (userId) => {
    const reset = await service.resetRuns(userId, id);
    track(userId, "automation_runs_reset", { automation_id: id, runs_cleared: reset.count, source: "app" });
    return done(reset);
  });
}

/**
 * How many people Message earlier comments would reach, on any plan. Sends
 * nothing. Reads Adeli once, so it never holds up the editor's other actions;
 * the send itself reads every comment.
 */
export async function previewEarlierComments(id: string): Promise<ActionResult<service.EarlierPreview>> {
  return guard((userId) => service.previewEarlierComments(userId, id, { quick: true }));
}

/** Every automation one person in the Audience triggered, for their contact detail. Reads only the user's own account. */
export async function getContactRuns(igUserId: string): Promise<ActionResult<{ runs: ContactRun[] }>> {
  return guard(async (userId) => ({ ok: true, runs: await listContactRuns((await requireAccount(userId)).id, igUserId) }));
}

/** Sends one person's failed Opening DM again, from the Audience. */
export async function retryRun(id: string, igUserId: string): Promise<ActionResult<{ stage: RunStage }>> {
  return guard(async (userId) => {
    const result = await service.retryRun(userId, id, igUserId);
    track(userId, "run_retried", { automation_id: id, ok: result.ok, source: "app" });
    return result.ok ? done(result) : result;
  });
}

/** Sends the flow to people who commented on the post in the last 5 days, before it went live. */
export async function messageEarlierComments(id: string): Promise<ActionResult<service.EarlierPreview>> {
  return guard(async (userId) => {
    const result = await service.messageEarlierComments(userId, id);
    if (result.ok) track(userId, "earlier_comments_sent", { automation_id: id, people: result.count, matched: result.total, complete: result.complete, source: "app" });
    else track(userId, "earlier_comments_rejected", { automation_id: id, source: "app", ...rejection(result) });
    return result.ok ? done(result) : result;
  });
}

/**
 * The consent page's answer for an OAuth request (Claude connecting to
 * `/mcp`). Without "Allow changes", the write scope is left out, so the
 * connection is read only. Better Auth then sends the browser back to the app.
 */
export async function answerConsent(form: FormData): Promise<void> {
  if (!authEnabled()) redirect("/automations");
  const oauthQuery = form.get("oauth_query");
  const requested = form.get("scope");
  if (typeof oauthQuery !== "string" || typeof requested !== "string") throw new Error("This sign-in request is incomplete. Start again from the app you were connecting.");
  const userId = await requireUserId().catch(() => null);
  const accepted = form.get("decision") === "allow";
  const allowWrite = accepted && form.get("allow_write") === "on";
  const url = await submitConsent({
    cookie: (await headers()).get("cookie") ?? "",
    oauthQuery,
    requestedScope: requested,
    accept: accepted,
    allowWrite: form.get("allow_write") === "on",
  });
  if (userId) track(userId, accepted ? "mcp_oauth_consent_allowed" : "mcp_oauth_consent_denied", accepted ? { allow_write: allowWrite } : {});
  redirect(url);
}

/** Creates an MCP API token. The full token is in the result and is never shown again. */
export async function createApiToken(input: { name: string; readOnly: boolean; expiry: TokenExpiry }): Promise<ActionResult<{ token: string }>> {
  return guard(async (userId) => {
    if (!TOKEN_EXPIRY_OPTIONS.includes(input.expiry)) throw new ActionError("Pick when the token expires.");
    const { token } = await createToken(userId, { name: input.name, readOnly: Boolean(input.readOnly), expiry: input.expiry });
    track(userId, "api_token_created", { read_only: Boolean(input.readOnly), expiry: input.expiry });
    return done({ token });
  });
}

/** A token in full, for the reveal and copy buttons on Connect to AI Agent. */
export async function revealApiToken(id: string): Promise<ActionResult<{ token: string }>> {
  return guard(async (userId) => {
    const token = await revealToken(userId, id);
    if (!token) throw new ActionError("This token can't be revealed. It was created before tokens could be revealed, or it was revoked.");
    // Reading only, so no revalidation.
    return { ok: true as const, token };
  });
}

export async function revokeApiToken(id: string): Promise<ActionResult> {
  return guard(async (userId) => {
    if (!(await revokeToken(userId, id))) throw new ActionError("This token was already revoked.");
    track(userId, "api_token_revoked");
    return done();
  });
}

/** Disconnects an app connected through OAuth (like Claude), so it has to ask again. */
export async function disconnectMcpApp(clientId: string): Promise<ActionResult> {
  return guard(async (userId) => {
    await disconnectApp(userId, clientId);
    track(userId, "mcp_app_disconnected");
    return done();
  });
}
