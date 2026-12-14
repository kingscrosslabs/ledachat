# Contributing to LedaChat

Thanks for helping. Bug reports, fixes and features are all welcome.

## Before you start

- **Bugs:** open an issue with what you did, what you expected and what happened. Leave out API keys, tokens and anyone's Instagram details.
- **Security problems:** don't open an issue. Follow [SECURITY.md](SECURITY.md).
- **Larger changes:** open an issue first so we can agree on the approach before you write the code. [docs/PRD.md](docs/PRD.md) has the spec and the decisions behind it.

## Set up

Follow [Run it locally](README.md#run-it-locally). You need Node.js 24 and an Adeli API key. Everything else is optional.

```bash
yarn typecheck
yarn lint
yarn test             # fake fetch and in-memory PGlite: no keys, no network
yarn check:self-host  # env variables documented, no hardcoded account IDs
yarn build
```

CI runs all five on every pull request.

## How the code is organised

| Path | What |
| --- | --- |
| `apps/web` | The app: automations, Instagram, webhooks, MCP |
| `apps/landing-page` | The ledachat.com marketing site |
| `packages/ui` | Theme tokens, shared components, automation schemas and defaults |

A few rules keep it working:

- **Every Instagram call goes through `@adeli/sdk`,** wrapped in `apps/web/src/lib/adeli/`. Nothing else calls Adeli directly.
- **Users only ever touch their own data.** Server code gets the user from `apps/web/src/lib/auth/session.ts` and passes `userId` down. Never trust a profile, account or automation ID that comes from the browser.
- **The MCP server and the app share one service layer.** MCP tools call `apps/web/src/lib/automations/service.ts`, the same code as the Server Actions.
- **It has to run for a fork with no extra accounts.** Anything that only serves the hosted ledachat.com (analytics, support chat, billing, alerts) reads its ID from an env variable and does nothing when it's empty. Add the variable, empty, to `apps/web/.env.example`. `yarn check:self-host` enforces this.
- **Nothing is mocked in the app.** Tests use a fake `fetch`; local testing runs against real Adeli ([docs/local-development.md](docs/local-development.md)).
- **Use the design tokens and shared components** in `packages/ui` ([docs/design.md](docs/design.md)). No ad hoc colours.
- **No em dashes** in UI text, docs or commit messages.

## Pull requests

- Keep each one to one change, with tests for new behaviour.
- Say what changed and why in the description, and add a screenshot for UI changes.
- Database changes: edit `apps/web/src/lib/db/schema.ts`, run `yarn db:generate`, and commit the migration.
- Never commit an API key, token or `.env.local`.

## License

LedaChat is [MIT licensed](LICENSE). By opening a pull request, you agree that your contribution is licensed under the MIT license too, and that King's Cross Labs may use it in the hosted ledachat.com.
