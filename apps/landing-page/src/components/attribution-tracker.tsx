"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { appUrlWithAttribution, captureAttribution, isAttributableAppHref, readAttribution } from "@/lib/attribution";

/** The app link an event happened on, or null. */
function appLinkFor(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest("a[href]");
  return link instanceof HTMLAnchorElement && isAttributableAppHref(link.href) ? link : null;
}

function decorate(link: HTMLAnchorElement) {
  link.href = appUrlWithAttribution(link.href, readAttribution());
}

/**
 * Mounted once in the root layout. On each page view it saves first-touch
 * attribution and adds it to every app link on the page (`src/lib/attribution.ts`).
 * Capture-phase listeners cover links rendered later, decorating them before
 * the browser follows the href; `contextmenu` covers "Open in new tab".
 */
export function AttributionTracker() {
  const pathname = usePathname();

  useEffect(() => {
    captureAttribution(window.location.href, document.referrer);
    for (const element of document.querySelectorAll("a[href]")) {
      if (element instanceof HTMLAnchorElement && isAttributableAppHref(element.href)) decorate(element);
    }
  }, [pathname]);

  useEffect(() => {
    const onLink = (event: MouseEvent) => {
      const link = appLinkFor(event.target);
      if (link) decorate(link);
    };
    document.addEventListener("click", onLink, true);
    document.addEventListener("auxclick", onLink, true);
    document.addEventListener("contextmenu", onLink, true);
    return () => {
      document.removeEventListener("click", onLink, true);
      document.removeEventListener("auxclick", onLink, true);
      document.removeEventListener("contextmenu", onLink, true);
    };
  }, []);

  return null;
}
