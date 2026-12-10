import { describe, expect, it } from "vitest";

import { attributionAnalytics, parseAttributionCookie, parseAttributionParams, serializeAttributionCookie } from "./attribution";

describe("sign-up attribution", () => {
  it("keeps only the known parameters, trimmed and capped", () => {
    const attribution = parseAttributionParams(new URLSearchParams({
      utm_source: " reddit ",
      utm_campaign: "x".repeat(300),
      ref: "https://www.reddit.com/r/instagram",
      landing_path: "/blog/manychat-alternative",
      email: "someone@example.com",
    }));
    expect(attribution).toMatchObject({ utm_source: "reddit", ref: "https://www.reddit.com/r/instagram", landingPath: "/blog/manychat-alternative" });
    expect(attribution?.utm_campaign).toHaveLength(200);
    expect(attribution).not.toHaveProperty("email");
    expect(attribution?.capturedAt).toEqual(expect.any(String));
  });

  it("is null without any, and refuses a landing path that isn't a path", () => {
    expect(parseAttributionParams(new URLSearchParams({ foo: "bar" }))).toBeNull();
    expect(parseAttributionParams(new URLSearchParams({ landing_path: "//evil.example" }))).toBeNull();
  });

  it("round-trips through the cookie, encoded or as Next hands it over", () => {
    const attribution = { utm_source: "newsletter", utm_content: "50% off", landingPath: "/" };
    const raw = serializeAttributionCookie(attribution, true).split(";")[0].split("=").slice(1).join("=");
    expect(parseAttributionCookie(raw)).toEqual(attribution);
    expect(parseAttributionCookie(decodeURIComponent(raw))).toEqual(attribution);
    expect(serializeAttributionCookie(attribution, true)).toContain("; Secure");
  });

  it("reads a malformed or hostile cookie as null or cleaned", () => {
    expect(parseAttributionCookie("not json")).toBeNull();
    expect(parseAttributionCookie("[1,2]")).toBeNull();
    expect(parseAttributionCookie(JSON.stringify({ utm_source: 5, landingPath: "https://evil.example", name: "Ada" }))).toBeNull();
  });

  it("gives PostHog the referrer's domain, never its full URL", () => {
    expect(attributionAnalytics({ utm_source: "x", ref: "https://www.google.com/search?q=secret", landingPath: "/" })).toEqual({
      properties: { landing_path: "/", utm_source: "x", referrer_domain: "google.com" },
      initialTraits: { first_touch_landing_path: "/", first_touch_utm_source: "x", first_touch_referrer_domain: "google.com" },
    });
    expect(attributionAnalytics(null)).toEqual({ properties: {}, initialTraits: {} });
  });
});
