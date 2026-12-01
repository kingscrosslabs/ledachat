"use client";

import { ArrowRight } from "lucide-react";
import { useEffect } from "react";

import { buttonVariants } from "@adeli-chat/ui/components/button";
import { cn } from "@adeli-chat/ui/lib/utils";

import { APP_URL } from "@/lib/links";

/** Sends people straight to the app, where Google sign-in creates their account. */
export function StartFree({ size = "lg", variant = "default", className }: { size?: "default" | "lg"; variant?: "default" | "outline"; className?: string }) {
  return (
    <a href={APP_URL} className={cn(buttonVariants({ size, variant }), className)}>
      Start free <ArrowRight data-icon="inline-end" />
    </a>
  );
}

/**
 * The old waitlist link, `ledachat.com/#waitlist`, is still out there in bios
 * and posts. Send it to the app like every other "Start free" button
 * (`/waitlist` redirects there itself; next.config.ts).
 */
export function WaitlistHashRedirect() {
  useEffect(() => {
    if (window.location.hash === "#waitlist") window.location.replace(APP_URL);
  }, []);
  return null;
}
