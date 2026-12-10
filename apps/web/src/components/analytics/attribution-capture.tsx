"use client";

import { useEffect } from "react";

import { ATTRIBUTION_COOKIE, parseAttributionParams, serializeAttributionCookie } from "@/lib/attribution";

/**
 * On `/sign-in`: keeps the UTMs, referrer and landing page the landing page
 * sent (`src/lib/attribution.ts`) in a cookie until the welcome screen saves
 * them. First touch wins, so an existing cookie is never overwritten.
 */
export function AttributionCapture() {
  useEffect(() => {
    try {
      if (document.cookie.split(";").some((part) => part.trim().startsWith(`${ATTRIBUTION_COOKIE}=`))) return;
      const attribution = parseAttributionParams(new URLSearchParams(window.location.search));
      if (attribution) document.cookie = serializeAttributionCookie(attribution, window.location.protocol === "https:");
    } catch {
      // Cookies blocked: sign-in still works, just without attribution.
    }
  }, []);
  return null;
}
