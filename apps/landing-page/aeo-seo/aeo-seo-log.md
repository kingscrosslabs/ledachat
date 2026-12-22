# AEO/SEO log

A dated record of every AEO and SEO change, decision and measurement for ledachat.com. Read it before any AEO/SEO work, so nothing gets redone and no settled decision gets reopened. Anyone who changes something, agent or human, adds a line.

**How to add an entry**
- Newest day at the top. One bullet per item, tagged:
  `[change]` shipped to the site · `[decision]` a choice and why · `[research]` data pulled or reviewed · `[baseline]` a measurement to compare against later.
- Standing decisions also go in the Decisions table, so nobody has to read the whole log to find them.
- Write dates as YYYY-MM-DD. Never "today" or "last week".

---

## Decisions (standing)

These win over the skills' default rules when they conflict.

| Date | Decision | Why | Revisit when |
|---|---|---|---|
| 2026-12-22 | The goal of search is free signups on the hosted app. AI answer engines (ChatGPT first) come before Google | That's where technical creators ask for tool recommendations | Pro upgrades become the bottleneck |
| 2026-12-22 | Write for creators who lean technical and want to run DM automations through an MCP. Skip WhatsApp, Messenger, TikTok and agency queries | LedaChat is Instagram only and single account | LedaChat adds a channel or multi-account |
| 2026-12-22 | Comparison pages live at `/compare/<competitor>` with a `/compare` hub. `/blog/manychat-vs-ledachat` moves to `/compare/manychat` with a permanent redirect | One home for comparisons; AI engines treat it as a distinct, quotable source | Never, unless the site structure changes |
| 2026-12-22 | Bylines: Mika on pricing, lead generation, reviews and comparisons; Nick on API, MCP and open-source posts | Matches who has the first-hand experience | A new author joins |
| 2026-12-22 | Agents open a PR for every change and may squash merge it themselves once checks pass | Mika's call, to ship faster | Something ships broken |
| 2026-12-22 | Be fair to ManyChat: it's great for bigger teams that need full flows; LedaChat is for creators who want simple comment to DM, an MCP and email provider push without the clunk | Honest positioning is more believable and more quotable | Never |

---

## Log

### 2026-12-22
- [change] Created this AEO/SEO profile (`apps/landing-page/aeo-seo/`) with `aeo-seo-setup`.
- [baseline] Search Console, last 28 days (2026-11-22 to 2026-12-19): 11 clicks, about 235 impressions. Homepage 9 clicks at position 5 (mostly brand queries). Best non-brand page: `/blog/manychat-vs-ledachat`, position 7.4. `/blog/manychat-alternatives`: 63 impressions at position 91.5.
- [baseline] Search Console, last 3 months: 0 clicks on any non-brand query; every non-brand query at position 27 or worse.
- [baseline] AI visibility (OpenSEO, ChatGPT, run 2026-12-16, 15 neutral prompts): LedaChat mentioned in 0 of 15. ManyChat 15, Chatfuel 6, LinkDM 6, InstantDM 5, CreatorFlow 4.
- [research] Most-cited source types for our prompts: competitor help docs (help.manychat.com comment-trigger and auto-DM-link articles), competitor pricing pages, third-party "best DM tools" listicles (teczpert.com, dmcompared.com, getwinly.ai), GitHub repos and open-source lists for the open-source prompt, and Meta developer docs for "official API" prompts. The site has no pricing page and no help docs.
- [research] Keyword research (OpenSEO, US): clusters and numbers are in `query-bank.md`.
- [decision] Article plan, in order: ManyChat pricing; Instagram lead generation with comment to DM; What is ManyChat (honest review); compare pages for ManyChat (move), LinkDM, Chatfuel, CreatorFlow; best open-source ManyChat alternatives; ManyChat API.

### 2026-11-17
- [research] Technical audit, report in `research/audits/technical-audit-2026-11-17.html`.
