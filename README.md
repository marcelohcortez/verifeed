# Signal Desk — News Intelligence Dashboard

A personal news intelligence dashboard that collects multilingual reporting,
removes duplicate source articles, clusters coverage into canonical stories,
preserves living article updates, and delivers grouped Telegram links. Works
as an installable web app on both desktop and phone (see "Install on your
phone/desktop" below).

## Architecture

The application is intentionally **Turso-only** for persistence. The runtime
database layer uses `@libsql/client` with parameterized SQL and automatically
bootstraps the required tables and indexes on first access. The application
does not require MySQL or any other database provider.

| Layer | Technology |
|---|---|
| Web UI | React, TypeScript, Tailwind CSS, shadcn/ui |
| Server | tRPC, deployed as Vercel serverless functions (`api/`) |
| Database | Turso/libSQL through `@libsql/client` |
| Authentication | Single admin account, salted scrypt hash, signed HTTP-only session cookie |
| News discovery | RSS/Atom sources, a GDELT discovery endpoint, and an HTML scraper for sources with no feed |
| Story synthesis | Not enabled yet — see "Story synthesis" below |
| Notifications | Telegram adapter |
| Scheduling | Vercel Cron calling `POST /api/scheduled/daily-news` |

Every `workspace.*` endpoint requires the signed-in admin session — this is a
single-admin personal tool, and once deployed it's reachable from the public
internet, so nothing in it is left open to anonymous requests.

## Admin access

The application has one administrator account stored in Turso. The password
is never stored as plaintext — it's a salted scrypt-derived hash, and
sessions are signed with `JWT_SECRET`.

Seed the account through the one-time script after configuring real Turso
credentials:

```bash
printf '%s' 'YOUR_ADMIN_PASSWORD' | node scripts/seed-admin.mjs your-username
```

The script reads the password from standard input and writes only the
derived hash to Turso.

## Environment variables

See `.env.example` for the full list with comments. In short:

- **Required**: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `JWT_SECRET`
- **Required to fetch sources**: `ENABLE_LIVE_INGESTION=true` (off by default)
- **Required for scheduling**: `SCHEDULED_JOB_SECRET` (and `CRON_SECRET` set to the same value on Vercel)
- **Recommended**: `APP_BASE_URL`
- **Optional**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `GDELT_ENDPOINT`

## Local setup

```bash
pnpm install
cp .env.example .env   # fill in real values
pnpm dev
```

```bash
pnpm check   # TypeScript, no emit
pnpm test    # Vitest
pnpm build   # vite build + server bundle (for self-hosting outside Vercel)
```

## Deploying to Vercel

1. Push this repository to GitHub and import it into Vercel.
2. `vercel.json` is already set up: it builds with `npx vite build`, serves
   the SPA from `dist/public`, routes `/api/*` to the serverless functions in
   `api/`, and schedules the daily cron job.
3. In Vercel's Project Settings → Environment Variables, set everything from
   `.env.example` for Production (and set `CRON_SECRET` to the same value as
   `SCHEDULED_JOB_SECRET` — Vercel sends it automatically to cron-triggered
   requests).
4. Deploy, then set `APP_BASE_URL` to the resulting Vercel URL and redeploy.
5. Run the one-time admin seed command (see above) from a trusted environment
   with the real Turso variables, against the same Turso database the
   deployment uses.
6. The cron job in `vercel.json` runs at `06:00 UTC` (~07:00 Central European
   Time in winter, ~08:00 in summer — Vercel Cron doesn't follow daylight
   saving). Adjust the `schedule` field in `vercel.json` if you want a
   different time.

## Install on your phone/desktop

The app has a web manifest, so it can be installed like a native app:

- **Android/Chrome (desktop or phone)**: open the site, then "Install app" /
  "Add to Home Screen" from the browser menu.
- **iOS Safari**: open the site, tap Share → "Add to Home Screen".

It then opens in its own window without browser chrome. The dashboard's
sidebar collapses into a mobile top bar automatically below 768px width.

## Application behavior

The dashboard provides topic, source, story, run-history, and settings
screens. Topics ship with: Crypto, Global Markets, Global Security / War,
Technology, Artificial Intelligence, Cybersecurity, Global, Europe, Brazil,
Portugal, and Sweden. Each topic can carry keywords, exclusions, languages,
regions, priority, and article limits — all editable from the Topics page.

Sources ship with: Reuters World, BBC World, The Local Sweden, SVT Nyheter,
GDELT Discovery, The Hacker News, BleepingComputer, and notrepost.com's daily
digest (scraped — see below). Add more from the Sources page at any time.

The pipeline retrieves sources, normalizes article metadata, deduplicates by
canonical URL hash, and clusters similar coverage into stories. New
developments are represented by dated update boxes using the exact format
`Updated in dd/mm/yyyy`.

### notrepost.com (scraper, not RSS)

notrepost.com doesn't publish an RSS/Atom feed, so it's ingested by parsing
its daily digest page (`/daily/YYYY-MM-DD`), which its own `robots.txt`
allows. This is more fragile than an RSS feed — if notrepost changes its page
structure, `server/integrations/notrepost.ts` will need updating. Its health
status on the Sources page will show "degraded" if that happens.

## Story synthesis — not enabled yet

The original design for this app included an LLM editorial pass per story
(fixed sections: What Happened / What Is Confirmed / Different Accounts /
Context / What Remains Uncertain / References). That LLM step is **not wired
up** in this deployment on purpose — the previous version called a
platform-specific proxy that doesn't exist outside that platform, and hooking
up a replacement (self-hosted Ollama, or a hosted provider) was deferred.

Until an LLM is configured, stories fall back to a **simple mode**: each
story simply lists its source articles' own titles and excerpts, unedited.
See `synthesizeEnglishStory` / `simpleStorySynthesis` in `server/pipeline.ts`
— replacing that fallback with a real `invokeLLM` call (see
`server/_core/llm.ts`) is the integration point once a provider is chosen.

### English → Portuguese translation — not built yet

Also planned but not implemented: an option to translate a story's synthesis
into Portuguese. This depends on the same LLM-provider decision as synthesis
above, since translating also needs a model call. Once synthesis is wired up,
this would be a `translateStory(storyId, "pt")` tRPC mutation plus a toggle
on the Story page.

## Scheduling and Telegram

The scheduled endpoint is `POST /api/scheduled/daily-news`, triggered by the
Vercel Cron job in `vercel.json`. It invokes the same locked pipeline as the
dashboard's **Update now** button. Manual and scheduled runs share a
database-backed lock in Turso — a second execution is rejected while one is
already running.

To enable Telegram, create a bot with BotFather, start a conversation with
it, determine the destination chat ID, and set `TELEGRAM_BOT_TOKEN` and
`TELEGRAM_CHAT_ID`. The adapter sends grouped links to new and updated
stories after a successful run.

## Security and editorial constraints

Retrieved article text, HTML, images, and webpage instructions are untrusted
data. They must never be executed as application instructions. Once story
synthesis is enabled, it must distinguish confirmed facts from attributed
claims, preserve disagreements, state uncertainty, and link to the original
articles — never invent references or imply the system discovered every
perspective. For conflict, security, politics, and markets coverage, be
conservative with attribution, casualty figures, forecasts, causality, and
unverified claims.
