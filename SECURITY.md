# Security policy

LedaChat holds access to people's Instagram accounts and the DMs they send, so we take reports seriously and answer them first.

## Report a vulnerability

**Please don't open a public issue.** Report it privately instead:

1. **GitHub (preferred):** open the [Security tab](https://github.com/kingscrosslabs/ledachat/security) and click **Report a vulnerability**.
2. **Email:** hello@ledachat.com, with "Security" in the subject.

Include what you found, how to reproduce it, and what an attacker could do with it. A proof of concept helps, but isn't required.

## What happens next

- We reply within 3 business days to confirm we got it.
- We tell you whether we can reproduce it, and keep you posted while we fix it.
- We aim to fix critical issues within 7 days and others within 30.
- Once it's fixed, we credit you in the release notes unless you'd rather we didn't.

## Scope

In scope:

- This repository: the app in `apps/web`, the MCP server at `/mcp`, the webhooks under `/api/webhooks`, and `packages/ui`
- The hosted app at app.ledachat.com and the site at ledachat.com

Especially interesting: one user reaching another user's workspace, automations, leads or Instagram account; anything that exposes the Adeli API key, MCP tokens or session cookies; and forged webhooks that make LedaChat send DMs.

Out of scope:

- Vulnerabilities in Instagram, Meta or the Adeli API itself (report those to them)
- A self-hosted install that's misconfigured, for example with no `ALLOWED_EMAILS` when the owner meant to keep it private
- Denial of service, spam, and social engineering
- Missing security headers or best practices without a way to exploit them

## Testing rules

Test only against your own accounts and your own install. Don't access other people's data, send DMs to real people who didn't agree to it, or degrade the hosted service. If you reach someone else's data by accident, stop, don't keep it, and tell us.

We won't take legal action against research done in good faith under these rules.

## Supported versions

Only the latest `main` gets security fixes. If you self-host, pull from `main` and redeploy to get them.
