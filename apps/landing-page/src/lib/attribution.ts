import { APP_URL } from "@/lib/links";

/**
 * Sign-up attribution: which page, campaign or site a visitor came from,
 * carried to the app's sign-in page so it is saved with the new user
 * (`apps/web/src/lib/attribution.ts`). Ported from Adeli's landing page.
 *
 * First touch wins. The first page view is saved to localStorage with its path
 * (`landing_path`), any utm_* parameters and the external referrer (`ref`). The
 * one exception: a saved direct visit (no utm_*, no referrer) gives way to the
 * first later visit that has one, so a campaign that brings someone back isn't
 * lost to an earlier direct visit.
 *
 * Every link to an app page gets those values added once the page has loaded,
 * and again as it is clicked (`components/attribution-tracker.tsx`). The
 * server-rendered href stays plain, so links work without JavaScript.
 *
 * Only these seven keys are added, and the app ignores anything else. Never
 * add names, emails or form inputs.
 */

const STORAGE_KEY = "ledachat_attribution";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

/** The app truncates longer values; trimming here keeps the URL short too. */
const MAX_VALUE_LENGTH = 200;

type AttributionKey = (typeof UTM_KEYS)[number] | "ref" | "landing_path";
export type Attribution = Partial<Record<AttributionKey, string>>;

const ALL_KEYS: readonly AttributionKey[] = [...UTM_KEYS, "ref", "landing_path"];

const APP_ORIGIN = new URL(APP_URL).origin;

function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, MAX_VALUE_LENGTH) : undefined;
}

/** True for ledachat.com, its subdomains (the app), and the current host (dev). */
function isOwnHost(hostname: string, currentHostname: string): boolean {
  return hostname === currentHostname || hostname === "ledachat.com" || hostname.endsWith(".ledachat.com") || hostname === new URL(APP_URL).hostname;
}

/** The external site the visitor came from, or undefined. */
function externalReferrer(referrer: string, currentHostname: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    return isOwnHost(url.hostname, currentHostname) ? undefined : clean(referrer);
  } catch {
    return undefined;
  }
}

/** What this page view says about where the visitor came from. */
export function attributionFromPageView(pageUrl: string, referrer: string): Attribution {
  const url = new URL(pageUrl);
  const found: Attribution = {};
  for (const key of UTM_KEYS) {
    const value = clean(url.searchParams.get(key));
    if (value) found[key] = value;
  }
  const ref = externalReferrer(referrer, url.hostname);
  if (ref) found.ref = ref;
  const landingPath = clean(url.pathname);
  if (landingPath) found.landing_path = landingPath;
  return found;
}

/** True when a touch says where the visitor came from, not just where they landed. */
function hasSource(attribution: Attribution): boolean {
  return Boolean(attribution.ref) || UTM_KEYS.some((key) => attribution[key]);
}

export function readAttribution(): Attribution | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const saved: Attribution = {};
    for (const key of ALL_KEYS) {
      const value = (parsed as Record<string, unknown>)[key];
      const cleaned = typeof value === "string" ? clean(value) : undefined;
      if (cleaned) saved[key] = cleaned;
    }
    return Object.keys(saved).length > 0 ? saved : null;
  } catch {
    return null;
  }
}

/** Saves this page view unless a first touch is already saved (see the exception above). */
export function captureAttribution(pageUrl: string, referrer: string): void {
  const found = attributionFromPageView(pageUrl, referrer);
  if (Object.keys(found).length === 0) return;
  try {
    const saved = readAttribution();
    if (saved && (hasSource(saved) || !hasSource(found))) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(found));
  } catch {
    // Storage blocked (private mode, settings): links stay plain.
  }
}

/**
 * True for a link to an app page a person opens in a browser. A signed-out
 * visitor following any of them lands on sign-in with the query kept
 * (`apps/web/src/proxy.ts`). The MCP server and API URLs are left alone.
 */
export function isAttributableAppHref(href: string): boolean {
  try {
    const url = new URL(href);
    if (url.origin !== APP_ORIGIN) return false;
    const path = url.pathname;
    return !(path === "/mcp" || path.startsWith("/mcp/") || path.startsWith("/api/") || path.startsWith("/.well-known/"));
  } catch {
    return false;
  }
}

/** `href` with the saved attribution set on it. Applying it twice changes nothing. */
export function appUrlWithAttribution(href: string, attribution: Attribution | null): string {
  if (!attribution) return href;
  const url = new URL(href);
  for (const key of ALL_KEYS) {
    const value = attribution[key];
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}
