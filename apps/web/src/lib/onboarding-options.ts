/**
 * "How did you hear about LedaChat?" on `/welcome`. The slug is stored, the
 * label is only copy: add a slug, never rename one, or old answers stop matching.
 */
export const REFERRAL_SOURCES = [
  { value: "chatgpt", label: "ChatGPT" },
  { value: "claude", label: "Claude" },
  { value: "perplexity", label: "Perplexity" },
  { value: "gemini", label: "Gemini" },
  { value: "google_search", label: "Google Search" },
  { value: "word_of_mouth", label: "Friend / word of mouth" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "x", label: "X / Twitter" },
  { value: "reddit", label: "Reddit" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "newsletter_blog", label: "Newsletter / blog" },
  { value: "mcp_directory", label: "MCP directory" },
  { value: "other", label: "Other" },
] as const;

export type ReferralSource = (typeof REFERRAL_SOURCES)[number]["value"];

/**
 * The AI assistants in `REFERRAL_SOURCES`. Picking one asks "What were you
 * searching for?". A new AI slug belongs in both lists.
 */
export const AI_REFERRAL_SOURCES = ["chatgpt", "claude", "perplexity", "gemini"] as const satisfies readonly ReferralSource[];

export function isAiReferralSource(value: string | null | undefined): value is (typeof AI_REFERRAL_SOURCES)[number] {
  return (AI_REFERRAL_SOURCES as readonly string[]).includes(value ?? "");
}

export const REFERRAL_SOURCE_VALUES = REFERRAL_SOURCES.map(({ value }) => value) as [ReferralSource, ...ReferralSource[]];

export function referralSourceLabel(value: string | null, other?: string | null): string | null {
  if (!value) return null;
  if (value === "other" && other) return `Other: ${other}`;
  return REFERRAL_SOURCES.find((source) => source.value === value)?.label ?? value;
}
