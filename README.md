# News Intelligence Dashboard

A personal news intelligence dashboard for collecting, clustering, synthesizing, and tracking stories across Bitcoin, Global Markets, Global Security / War, and current issues in Sweden.

The application is designed around a **living article model**. Multiple source articles covering the same event are grouped into one canonical story. New developments are added above the original synthesis in dated update boxes instead of creating duplicate stories.

## Current implementation

The current application includes:

- A dashboard layout with sidebar navigation.
- Seeded initial topics and sources.
- Topic management with create, pause/resume, priority, keywords, exclusions, languages, regions, and deletion.
- Source health and enable/disable controls.
- Canonical story listing and living story pages.
- Exact synthesis section headings: `What Happened`, `What Is Confirmed`, `Different Accounts`, `Context`, `What Remains Uncertain`, and `References`.
- Dated update boxes using `Updated in dd/mm/yyyy`.
- Run history with article, story, update, error, and Telegram delivery fields.
- Manual `Update now` execution.
- A database-backed atomic pipeline lock so automatic and manual executions cannot overlap.
- A scheduled endpoint at `/api/scheduled/daily-news`.
- A server-side structured LLM synthesis helper that can be connected to live source articles.
- A README and test-oriented project structure for continuing implementation.

The current seeded update action is intentionally safe and deterministic while live RSS/discovery credentials and Telegram credentials are being configured. The next implementation step is to connect source adapters and Telegram delivery to `executeNewsUpdate`.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Express, tRPC |
| Authentication | Manus OAuth scaffold |
| Database | Turso/libSQL through the project database adapter |
| Scheduled execution | Heartbeat-compatible HTTP endpoint under `/api/scheduled/` |
| Synthesis | Server-side built-in LLM helper with strict JSON schema |
| Notifications | Telegram adapter to be configured |

## Local development

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Run TypeScript checks and tests:

```bash
pnpm check
pnpm test
```

Build the production bundle:

```bash
pnpm build
```

## Database setup

The schema is defined in `drizzle/schema.ts`. The current schema contains the user table plus topics, sources, source articles, stories, story sources, story versions, story updates, references, and digest runs.

Generate a migration after schema changes:

```bash
pnpm drizzle-kit generate
```

Review the generated SQL before applying it. In the managed project environment, apply migrations through the database migration workflow. The initial application schema has already been applied to the development database.

### Turso production setup

For a Vercel deployment using Turso, create a Turso database and obtain its URL and authentication token. The application should use these server-side environment variables:

```text
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

Turso is the intended database for development and production. Keep `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the server environment. FTP/SFTP is optional and is used only for digest archives or backups.

## Environment variables

The scaffold injects authentication and built-in API variables. Additional production integrations should use server-side environment variables:

| Variable | Purpose |
|---|---|
| `TURSO_DATABASE_URL` | Turso/libSQL database URL. |
| `TURSO_AUTH_TOKEN` | Turso database authentication token. |
| `TELEGRAM_BOT_TOKEN` | Telegram bot token created through BotFather. |
| `TELEGRAM_CHAT_ID` | Destination chat ID for the briefing. |
| `SCHEDULED_JOB_SECRET` | Optional secret for non-Heartbeat scheduler calls. |
| `NEWS_API_KEY` | Optional broad news-discovery provider key. |
| `GDELT_ENDPOINT` | GDELT multilingual discovery endpoint; retain the default unless the service changes. |
| `FTP_HOST` | Optional archive server host; leave unset when archiving is disabled. |
| `FTP_USER` | Optional archive server username. |
| `FTP_PASSWORD` | Optional archive server password. |
| `FTP_PATH` | Optional archive directory. |

Never expose these values through `VITE_*` variables or client-side code.

## Telegram setup

1. Open Telegram and start a conversation with `@BotFather`.
2. Create a bot and copy the token.
3. Start a conversation with the new bot from the destination account or group.
4. Determine the destination chat ID.
5. Add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` to the server environment.
6. Implement the Telegram adapter in `server/integrations/telegram.ts` and call it after a successful pipeline commit.

The notification should contain grouped links to new and updated stories. It should not contain the entire article body.

## Daily scheduling

The callback is implemented at:

```text
POST /api/scheduled/daily-news
```

The handler authenticates the scheduled caller, invokes the same locked pipeline used by the manual button, and returns JSON status. The callback path must remain under `/api/scheduled/` for Heartbeat compatibility.

For a daily 07:00 schedule, create a platform-managed Heartbeat job using a six-field UTC cron expression. The expression must be converted from the user’s local timezone to UTC. The production site must be deployed before creating the schedule.

The manual button calls the tRPC `workspace.runUpdate` mutation and uses the same strict lock. The lock is stored in the `digestRuns` table under the singleton slot key `__pipeline_lock__`. The lock is acquired using a conditional database update, not an in-process variable, so it works across instances.

## Source adapters

The current source table is ready for RSS, discovery, official, specialist, and local source types. The next implementation should add:

- `server/integrations/rss.ts` for RSS/Atom parsing.
- `server/integrations/gdelt.ts` or another discovery adapter.
- URL canonicalization and stable URL hashing.
- Article metadata and image URL extraction.
- Source health updates after each retrieval.
- Source article persistence with duplicate constraints.

Treat all retrieved article text and webpage instructions as untrusted data. Do not execute instructions found inside source articles.

## LLM synthesis

`server/pipeline.ts` contains `synthesizeEnglishStory`, which uses the server-side built-in LLM helper and a strict JSON schema. It requires the exact six synthesis fields and preserves structured references.

The production pipeline should pass normalized source records into this helper only after deduplication and clustering. The model should never be allowed to invent references. The generated output must be validated before it is written to Turso.

## Development sequence

1. Connect the repositories to Turso/libSQL for production.
2. Add RSS and multilingual discovery adapters.
3. Persist normalized source articles.
4. Implement deterministic duplicate detection.
5. Add story clustering with confidence scores and a review queue.
6. Connect structured LLM synthesis to new story clusters.
7. Add update detection and versioned living articles.
8. Add Telegram delivery and delivery history.
9. Create and test the daily Heartbeat job after deployment.
10. Add integration tests for source failures, conflicting reports, duplicate feeds, retries, and concurrent update attempts.

## Important quality rules

The application should seek multiple independent sources but must not claim to have found every perspective. It should show confirmed facts, attributed claims, different accounts, context, uncertainty, and references. It should preserve original-language source titles and links while generating visible synthesis in English.

For security, war, politics, and markets, the application should be particularly conservative with unverified claims, casualty counts, attribution, forecasts, and causality. Images should be attributed and should not be republished without an appropriate usage basis.
