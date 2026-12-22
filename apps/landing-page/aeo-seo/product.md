# Product

What LedaChat is, who it's for, and how to talk about it. Every page the skills write is aimed at the reader described here and uses only the facts this file points to.

## What it is

LedaChat is a free, open-source Instagram comment to DM app: when someone comments a keyword on a post or reel, or replies to a story, it replies publicly, DMs them a link, can check they follow you and collect their email, and you can set the whole thing up by chatting with Claude, ChatGPT or Cursor through its built-in MCP. Use the hosted app or self-host it on Vercel.

## Who it's for

Creators who lean technical and want to run their DM automations through an AI agent (MCP) instead of a flow builder. They post reels with a "comment X to get the guide" call to action, they already use Claude, ChatGPT or Cursor, and they're either paying a ManyChat bill that grows with every viral reel or don't want to start paying one. The page goal is a free signup on the hosted app.

## Who it isn't for

- People who want WhatsApp, Facebook Messenger or TikTok automation. LedaChat is Instagram only
- Agencies managing many client accounts from one login
- Bigger teams that need a full chatbot builder: multi-step flows, live chat inboxes, multichannel. ManyChat or Chatfuel fit them better, and pages can say so honestly

## What makes it different

- **One flat price that doesn't grow with your reach.** Free for 3 live automations, then $25 a month for unlimited, whether 50 or 50,000 people comment. ManyChat prices by active contacts
- **Built-in MCP.** Create, edit and launch automations by asking Claude, ChatGPT, Cursor or any MCP client. No flow builder required
- **Open source and self-hostable.** MIT licensed (`kingscrosslabs/ledachat` on GitHub), deploys to Vercel; self-hosted installs have no limits
- **Pushes captured emails to your email provider** (Klaviyo, Loops) instead of keeping leads locked inside the tool

## Voice

See `docs/brand.md` section 5: plain, friendly, short; talk to a creator, not a developer (except in setup docs); sentence case; name things the way Instagram does ("comment", "DM", "post or reel"). **No em dashes anywhere.** The product name is always "LedaChat", one word.

## Where the true facts live

The skills never state a product fact that isn't in one of these. If a page needs a fact that isn't here, the skill asks.

| Fact | Source of truth |
|---|---|
| Pricing | `packages/ui/src/billing/plans.ts` (Free: 3 live automations, "Powered by LedaChat" after the Final DM; Pro: $25/month, unlimited, no branding). Self-hosted: no limits |
| What's live vs. coming soon | `docs/PRD.md` (section 10 milestones) and the landing page features and comparison table (`apps/landing-page/src/components/landing-page.tsx`) |
| Approved claims and FAQs | The landing page FAQ and comparison table in `apps/landing-page/src/components/landing-page.tsx` |
| What the product actually does | `docs/PRD.md`, the MCP docs at `/docs/mcp` (`apps/landing-page/src/app/docs/mcp/`), and the MCP tool list in `apps/web/src/lib/mcp/` |

## Where customer evidence lives

<!-- None yet. Candidates: the welcome screen's "how did you hear about us" answers, Crisp support chats, Slack #dopamine-hits sign-up alerts -->

## Proof you can cite

<!-- No published proof yet (2026-12-22). Add user counts, automations run or DMs sent once Mika approves them -->
