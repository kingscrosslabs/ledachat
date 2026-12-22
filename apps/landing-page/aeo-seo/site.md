# Site

The facts about ledachat.com. The skills read this to know where pages go, how to check and ship them, and what the site already does on its own.

## Basics

- **Domain:** https://www.ledachat.com (the bare ledachat.com 308-redirects to www)
- **Brand suffix:** " | LedaChat" (11 characters). Blog titles are capped at 49 characters by the build, so title + suffix stays at 60 or fewer
- **Primary goal:** free signups on the hosted app (app.ledachat.com). AI answer engines (ChatGPT first) are the priority, Google second
- **Languages and regions:** English, US first

## Stack

- **Framework and hosting:** Next.js 16 App Router on Vercel. Read `node_modules/next/dist/docs/` before writing route code: this Next version has breaking changes (`apps/landing-page/AGENTS.md`)
- **Repo and app folder:** `kingscrosslabs/ledachat` (local folder `adeli-chat`), Yarn 4 workspaces. The marketing site is `apps/landing-page` (`@adeli-chat/landing-page`)
- **Dev server:** `yarn dev:landing` from the repo root, http://localhost:3031
- **Design system:** `packages/ui` (`@adeli-chat/ui`): theme tokens, shared components, brand. Rules in `docs/design.md`. No ad hoc colours

## Where each page type lives

| Page type | URL pattern | Source file or folder | Copy this one |
|---|---|---|---|
| Blog post | /blog/<slug> | `apps/landing-page/content/blog/<slug>.md` | `content/blog/instagram-auto-reply-comments.md` (how-to), `content/blog/manychat-alternatives.md` (listicle), `content/blog/manychat-mcp.md` (explainer) |
| Comparison page | /compare/<competitor> | Not built yet. Decided 2026-12-22 (see the log): a `/compare` hub plus one page per competitor | The first one built becomes the template |

- **Where a new page gets registered:**
  - Blog post: nothing besides the file. Sitemap, `llms.txt`, RSS, the `.md` mirror and the share image are generated. To make a post linkable from other posts, it's already covered: posts can link to any `/blog/<slug>` that exists
  - Any non-blog page (including `/compare/*`): add it to `apps/landing-page/src/lib/site-pages.ts` (posts may only link to pages listed there, the build fails otherwise), `src/app/sitemap.ts`, and `src/app/llms.txt`
- **List of every page:** `apps/landing-page/src/lib/site-pages.ts` plus the posts in `content/blog/`, or the live https://www.ledachat.com/sitemap.xml
- **Authors:** `apps/landing-page/src/lib/blog/authors.ts` (`mika`, `nick`). Mika signs pricing, lead generation, review and comparison pages. Nick signs API, MCP and open-source posts

## Commands

| Step | Command | Notes |
|---|---|---|
| Scaffold a page | none | Copy the "Copy this one" file for its type |
| Check a page | `yarn workspace @adeli-chat/landing-page build` | Runs the blog quality gate (`src/lib/blog/validate.ts`: dead internal links, title length, description 110 to 160 characters, em dashes, links to competitor sites, second H1) and `scripts/check-seo.mjs` |
| Typecheck and lint | `yarn workspace @adeli-chat/landing-page typecheck` and `lint` | Needed for any change to `src/` |
| Build | `yarn workspace @adeli-chat/landing-page build` | Safe locally. The IndexNow ping runs only in CI after a production deploy |

## Shipping

- **How a page goes live:** a branch and a pull request, squash merged into main, which auto-deploys on Vercel. Agents may open the PR and squash merge it themselves once checks pass (decided 2026-12-22)
- **Never:** commit an Adeli API key or any `.env*` file; link to a competitor's site from a page (the build blocks it); use an em dash anywhere, including commit messages
- **After deploy:** the page and its `.md` mirror both load, and the page appears in `/sitemap.xml` and `/llms.txt`

## What the site does automatically

- [x] Sitemap (`src/app/sitemap.ts`)
- [x] robots.txt (`src/app/robots.ts`)
- [x] `llms.txt` (`src/app/llms.txt`). `llms-full.txt` is missing (404)
- [x] A Markdown mirror of each blog post (`/blog/<slug>.md`)
- [x] JSON-LD: BlogPosting or TechArticle, Person, FAQPage, BreadcrumbList, Organization, WebSite
- [x] Open Graph and share images (generated per post)
- [x] RSS (`/blog/rss.xml`)
- [x] IndexNow ping on deploy (`scripts/indexnow.mjs`, `.github/workflows/landing-indexnow.yml`)
- [x] Canonical tags and one canonical host (www)

## Search data

- **OpenSEO project:** LedaChat (ledachat.com). AI visibility tracker: 15 prompts, ChatGPT, weekly
- **Search Console property:** sc-domain:ledachat.com (connected in OpenSEO). Google Analytics property "LedaChat" also connected
- **Bing Webmaster Tools:** unknown

### New domain setup checklist

- [x] Verified in Google Search Console <!-- date unknown -->
- [ ] Sitemap submitted in Google Search Console <!-- date -->
- [ ] Verified in Bing Webmaster Tools, sitemap submitted <!-- date -->
- [ ] Submitted to Brave Search (https://search.brave.com/submit-url) <!-- date -->
- [x] IndexNow pings Bing on every production deploy <!-- date unknown -->
- **Credit budget:** <!-- not set yet. Suggested: about 25 credits per page and 300 per weekly batch; ask before any batch over 2,000 -->
