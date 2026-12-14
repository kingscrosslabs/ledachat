<p align="center">
  <a href="https://www.ledachat.com">
    <img src="./.github/assets/logo.svg" width="120" height="120" alt="LedaChat logo" />
  </a>
  <h1 align="center">LedaChat</h1>
  <p align="center">
    Free, open-source Instagram Comment to DM automations. A ManyChat alternative you can run yourself.
  </p>
</p>

<p align="center">
  <a href="https://github.com/kingscrosslabs/ledachat/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/kingscrosslabs/ledachat/ci.yml?branch=main&label=CI" alt="CI status" /></a>
  <a href="https://github.com/kingscrosslabs/ledachat/blob/main/LICENSE"><img src="https://img.shields.io/github/license/kingscrosslabs/ledachat?color=702EC7" alt="MIT license" /></a>
  <img src="https://img.shields.io/github/package-json/v/kingscrosslabs/ledachat?color=702EC7&label=version" alt="LedaChat version" />
  <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkingscrosslabs%2Fledachat%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&color=339933&logo=nodedotjs&logoColor=white" alt="Node.js version" />
  <a href="https://www.npmjs.com/package/@adeli/sdk"><img src="https://img.shields.io/npm/v/@adeli/sdk?label=%40adeli%2Fsdk&color=0a807a" alt="@adeli/sdk on npm" /></a>
  <a href="https://www.tryadeli.com"><img src="https://img.shields.io/badge/powered%20by-Adeli-0a807a" alt="Powered by Adeli" /></a>
</p>

<p align="center">
  <a href="https://www.ledachat.com">Website</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="#deploy-your-own">Self-host</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="#use-with-claude-mcp">MCP server</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://www.tryadeli.com">Powered by Adeli</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://www.tryadeli.com/docs/api">Adeli API reference</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="docs/PRD.md">Spec</a>
</p>

<br />

## Introduction

When someone comments a keyword on your post, LedaChat replies to their comment and sends them a DM with your link. Use the hosted version at [ledachat.com](https://www.ledachat.com), or fork this repo and run your own.

- **Comment to DM and Story Reply:** a matching comment gets a public reply and an opening DM with a button, and a tap sends the final DM with your link
- **Follow gate and email capture:** ask people to follow you, or for their email, before the link arrives
- **Your own workspace:** every person who signs in gets their own Instagram account, automations, stats and webhook
- **Works with AI agents:** an MCP server lets Claude, ChatGPT, Cursor and others build and manage your automations
- **One key to run it:** Instagram calls run through the [Adeli](https://www.tryadeli.com) API, so you need one Adeli API key and nothing else to try it locally
- **Open source:** MIT licensed, Next.js and Postgres (or PGlite locally)

## Run it locally

You need Node.js 24 and an Adeli API key ([how to get one](#get-your-adeli-api-key)).

```bash
git clone https://github.com/kingscrosslabs/ledachat.git
cd ledachat
corepack enable
yarn install
cp apps/web/.env.example apps/web/.env.local
```

Open `apps/web/.env.local`, set `ADELI_API_KEY`, and leave everything else empty. Then:

```bash
yarn dev
```

Open http://localhost:3030 and click **Connect Instagram**. That's it:

- **No database to set up.** Locally the app uses PGlite, stored in `apps/web/.data`.
- **No login.** Without Google variables, local mode runs as a single user.
- **No other accounts.** Every other variable in `.env.example` is optional, and most are only for the hosted ledachat.com (see [What you can ignore](#what-you-can-ignore)).

Nothing is mocked: every Instagram call goes through [`@adeli/sdk`](https://www.npmjs.com/package/@adeli/sdk) to your real account. To make Instagram's webhooks reach your laptop, so a real comment triggers a real DM, follow [docs/local-development.md](docs/local-development.md).

## Get your Adeli API key

Whoever runs the install needs one Adeli API key. The people who sign in to your LedaChat don't.

1. **Create an Adeli account.** Go to [app.tryadeli.com](https://app.tryadeli.com/sign-in) and sign in with Google. Your first sign-in creates your organization.
2. **Create an API key.** Open [API keys](https://app.tryadeli.com/settings/api-keys), label it "LedaChat", and click **Create key**. It needs to be able to create profiles, connect accounts, read posts, reply to comments, send messages and manage webhooks.
3. **Copy the key now.** Adeli shows it only once. It starts with `rk_live_`.
4. **Set it as `ADELI_API_KEY`:** in `apps/web/.env.local` locally, or in your host's environment variables. Restart or redeploy afterwards.

Never commit a key. It stays on the server and is never sent to the browser. If Adeli stops accepting it, LedaChat shows a banner on every page until you replace it.

### How LedaChat uses Adeli

One install uses one Adeli organization, through `ADELI_API_KEY`. Every person who signs in gets their own [profile](https://www.tryadeli.com/docs/api/profiles/create-profile) in that organization, and their Instagram account, posts and webhook live on it. LedaChat only ever reads or writes the signed-in person's own profile. **Connect Instagram** runs Instagram Login through Adeli, so nobody else needs an Adeli account.

## Deploy your own

Once it's on the internet, LedaChat needs a real database and a login, so strangers can't open your workspace. That's three things on top of your Adeli key: Postgres, a Google OAuth client and a secret.

1. **Fork this repo** and import it in Vercel. Set **Root Directory** to `apps/web` and keep the other defaults: the `vercel-build` script applies database migrations, then runs `next build`.
2. **Add Postgres.** In the project's Storage tab, add Neon from the Marketplace. It sets `DATABASE_URL`.
3. **Create a Google OAuth client** in Google Cloud Console (APIs & Services, Credentials, OAuth client ID, type "Web application"). Add the redirect URI `https://<your-domain>/api/auth/callback/google`.
4. **Set the environment variables** below, then redeploy.
5. **Allowlist the connect redirect.** In Adeli, under Settings, OAuth, add `https://<your-domain>/connect`.
6. **Sign in with Google and click Connect Instagram.** Adeli runs Instagram Login, then LedaChat registers a webhook just for you.

| Variable | Required | What to set |
| --- | --- | --- |
| `ADELI_API_KEY` | Yes | Your Adeli API key, `rk_live_...` |
| `DATABASE_URL` | Yes | Set by the Neon integration. Use the pooled connection string. |
| `BETTER_AUTH_SECRET` | Yes | Run `openssl rand -base64 32`. Keep it stable: it also encrypts MCP API tokens. |
| `GOOGLE_CLIENT_ID` | Yes | From your Google OAuth client |
| `GOOGLE_CLIENT_SECRET` | Yes | From your Google OAuth client |
| `LEDACHAT_BRANDING` | Recommended | Set to `off`. Otherwise every Final DM ends with "Powered by LedaChat". |
| `ALLOWED_EMAILS` | Recommended | Comma-separated emails that may sign in. Empty: anyone with a Google account can sign in and get a workspace on your Adeli key. |
| `APP_URL` | No | Your public URL, if you use a custom domain. Defaults to the Vercel production domain. |
| `MISSED_TAP_RECOVERY` | No | Set to `off` if you host somewhere other than Vercel. It uses Vercel Workflow to catch button taps Instagram's webhook dropped. |

That's the whole list. Leave every other variable empty.

**On Vercel's Hobby plan,** delete the `crons` entry from `apps/web/vercel.json` before deploying. Hobby only allows daily cron jobs, and that one runs every minute to retry pushing captured emails to Klaviyo or Loops. Without it, a failed push is retried when the user clicks **Retry** in Settings. On Pro, keep it and set `CRON_SECRET` to a random string.

Google sign-in only works on domains registered in the OAuth client, so preview deployments with random URLs can't sign in unless you add them.

Not on Vercel? It's a standard Next.js app: run `yarn workspace @adeli-chat/web build` and `start` with the same variables, after `yarn workspace @adeli-chat/web db:migrate`.

## What you can ignore

`.env.example` lists more variables than the ones above. They run the hosted ledachat.com, and the app works without every one of them: leave them empty and that feature is simply off.

| Service | Variables | What it does on ledachat.com |
| --- | --- | --- |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Pro plan billing. Empty: nothing is limited, every user gets every feature. |
| Slack | `SLACK_BILLING_ALERT_WEBHOOK_URL`, `SLACK_SIGNUP_WEBHOOK_URL` | Alerts to the LedaChat team |
| PostHog | `NEXT_PUBLIC_POSTHOG_*` | Product analytics |
| Google Tag Manager | `GTM_ID` | Ad and marketing tags |
| Crisp | `CRISP_WEBSITE_ID` | The support chat bubble |
| Loops | `LOOPS_API_KEY` | Welcome email on sign-up. (Users connecting their own Klaviyo or Loops in Settings is separate and needs nothing from you.) |
| Better Auth Infrastructure | `BETTER_AUTH_API_KEY` | A dashboard of users and sessions |
| Self-run Adeli | `ADELI_API_BASE_URL` | Only if you run your own Adeli server. Empty means the hosted Adeli. |

The marketing site in `apps/landing-page` is ledachat.com's homepage. You don't need it to run the app.

## Use with Claude (MCP)

Your install is also an MCP server at `https://<your-domain>/mcp`, so Claude can list, create and manage your automations: "make a Comment to DM automation for my latest reel that sends the GUIDE link", "pause everything on that post".

Open **Connect to AI Agent** in the app sidebar for setup guides for Claude, ChatGPT, Cursor, Perplexity and any other MCP client, with your URL filled in.

- **Claude, ChatGPT, Cursor and Perplexity** sign in with Google (OAuth), so this needs a deployed install with Google sign-in.
- **Claude Code:** `claude mcp add --transport http ledachat https://<your-domain>/mcp`, then type `/mcp` and choose Authenticate.
- **Other MCP clients:** use the server URL with `Authorization: Bearer <token>`. Tokens start with `adc_`; every user gets a **Default** one in the app.

A token or connection only reaches its owner's automations. Tools: `get_workspace`, `connect_instagram`, `list_automations`, `get_automation`, `list_posts`, `list_stories`, `create_automation` (always a draft), `update_automation`, `go_live`, `pause_automation`, `duplicate_automation`, `delete_automation`, `reset_runs`, `retry_run`, `message_earlier_comments`, `list_audience`. They use the same validation as the editor.

Using the hosted ledachat.com instead? Install the Claude Code plugin with `/plugin install ledachat --marketplace kingscrosslabs/ledachat`.

## Contributing

| Path | What | Dev |
| --- | --- | --- |
| `apps/web` | The app: automations, Instagram, webhooks, MCP | `yarn dev` (port 3030) |
| `apps/landing-page` | The ledachat.com marketing site | `yarn dev:landing` (port 3031) |
| `packages/ui` | Theme tokens and components both apps share | |

`yarn typecheck`, `yarn lint`, `yarn test`, `yarn check:self-host` and `yarn build` run in CI. Tests need no keys. Pull requests are welcome: read [CONTRIBUTING.md](CONTRIBUTING.md) first.

Found a security problem? Don't open an issue: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The LedaChat name and logo, and the Adeli logo in `apps/landing-page/public/brand/`, aren't covered by the MIT license: if you run a public fork, give it your own name and logo.

Follow Meta's Platform Terms and Instagram's messaging policies when you run automations.
