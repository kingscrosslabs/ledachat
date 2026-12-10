/**
 * First-touch sign-up attribution. The landing page (ledachat.com) links to
 * `/sign-in` with UTM parameters, `ref` (the external referrer the visitor
 * arrived with) and `landing_path` (the first marketing page they opened;
 * `apps/landing-page/src/lib/attribution.ts`). A visitor can also land on the
 * app with UTMs directly. The sign-in page keeps them in a cookie until the
 * welcome screen, which stores them on the user's `user_onboarding` row, in
 * PostHog and in the Slack sign-up message (`src/lib/onboarding.ts`).
 * Ported from Adeli, without its CTA and plan tracking.
 *
 * Only the LedaChat user's own visit, never a commenter's or lead's details.
 */

export const ATTRIBUTION_COOKIE = "ledachat_attribution";
export const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const ATTRIBUTION_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "ref"] as const;
const MAX_VALUE_LENGTH = 200;

export type AttributionParam = (typeof ATTRIBUTION_PARAMS)[number];
export type SignupAttribution = Partial<Record<AttributionParam, string>> & { landingPath?: string; capturedAt?: string };

const clean = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, MAX_VALUE_LENGTH) : "");

/** A landing-page path: starts with one `/`, so a full URL or `//host` is refused. */
const cleanPath = (value: unknown) => {
  const path = clean(value);
  return path.startsWith("/") && !path.startsWith("//") ? path : "";
};

/** The known parameters from a URL's query, or null when none are present. Unknown keys are dropped. */
export function parseAttributionParams(searchParams: URLSearchParams): SignupAttribution | null {
  const attribution: SignupAttribution = {};
  for (const key of ATTRIBUTION_PARAMS) {
    const value = clean(searchParams.get(key));
    if (value) attribution[key] = value;
  }
  const landingPath = cleanPath(searchParams.get("landing_path"));
  if (landingPath) attribution.landingPath = landingPath;
  if (!Object.keys(attribution).length) return null;
  attribution.capturedAt = new Date().toISOString();
  return attribution;
}

/** The cookie's value (already read from the request), or null when missing or malformed. */
export function parseAttributionCookie(raw: string | null | undefined): SignupAttribution | null {
  if (!raw) return null;
  try {
    // Next hands cookies over decoded; a raw header value is still URI-encoded.
    const parsed: unknown = raw.startsWith("{") ? JSON.parse(raw) : JSON.parse(decodeURIComponent(raw));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const attribution: SignupAttribution = {};
    for (const key of [...ATTRIBUTION_PARAMS, "capturedAt"] as const) {
      const value = clean((parsed as Record<string, unknown>)[key]);
      if (value) attribution[key] = value;
    }
    const landingPath = cleanPath((parsed as Record<string, unknown>).landingPath);
    if (landingPath) attribution.landingPath = landingPath;
    return Object.keys(attribution).length ? attribution : null;
  } catch {
    return null;
  }
}

/** The `document.cookie` string the sign-in page writes. */
export function serializeAttributionCookie(attribution: SignupAttribution, secure: boolean) {
  return `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(attribution))}; Path=/; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** The referrer's hostname without `www.`, or undefined. The full URL can carry anything in its query. */
export function referrerDomain(ref: string | undefined): string | undefined {
  if (!ref) return undefined;
  try {
    return new URL(ref).hostname.replace(/^www\./, "") || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Attribution for PostHog: event properties, and `first_touch_*` person
 * properties to set once. PostHog's own `$initial_*` describe the first app
 * page it saw (`/sign-in`); these describe the marketing site's first touch.
 */
export function attributionAnalytics(attribution: SignupAttribution | null) {
  const properties = Object.fromEntries(Object.entries({
    landing_path: attribution?.landingPath,
    utm_source: attribution?.utm_source,
    utm_medium: attribution?.utm_medium,
    utm_campaign: attribution?.utm_campaign,
    utm_term: attribution?.utm_term,
    utm_content: attribution?.utm_content,
    referrer_domain: referrerDomain(attribution?.ref),
  }).filter((entry): entry is [string, string] => Boolean(entry[1])));
  return {
    properties,
    initialTraits: Object.fromEntries(Object.entries(properties).map(([key, value]) => [`first_touch_${key}`, value])),
  };
}
