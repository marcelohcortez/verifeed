# VeriFeed

A personal news dashboard that shows every new article from its sources. When
other sources cover the same news, they are linked in the original's footer
instead of appearing twice. English only for now. Works as an installable web
app on desktop and phone (see "Install on your phone/desktop" below).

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
| News discovery | RSS/Atom sources and an HTML scraper for sources with no feed |
| Story building | Original article + title-similarity match against the other sources (no LLM) |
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

Once signed in, change the username or password on the **Admin** page. Either
change signs out every other device. If you forget the password, run the
script again with your current username.

## Environment variables

See `.env.example` for the full list with comments. In short:

- **Required**: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `JWT_SECRET`
- **Required to fetch sources**: `ENABLE_LIVE_INGESTION=true` (off by default)
- **Required for scheduling**: `SCHEDULED_JOB_SECRET` (and `CRON_SECRET` set to the same value on Vercel)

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
4. Deploy.
5. Run the one-time admin seed command (see above) from a trusted environment
   with the real Turso variables, against the same Turso database the
   deployment uses.
6. The cron job in `vercel.json` runs at `06:00 UTC` (~07:00 Central European
   Time in winter, ~08:00 in summer — Vercel Cron doesn't follow daylight
   saving). Adjust the `schedule` field in `vercel.json` if you want a
   different time.

## Install on your phone/desktop

**Android app (APK):** see [docs/ANDROID-APP.md](docs/ANDROID-APP.md). It is built by GitHub Actions on a version tag (`pnpm release 0.1`) and needs the deployed site plus the signing secrets described there.

The app also has a web manifest, so it can be installed like a native app:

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

Sources ship with: BBC World, The Local Sweden, The Hacker News,
BleepingComputer, and notrepost.com's daily digest (scraped — see below). All
English. Add more from the Sources page at any time; only active sources whose
language is "English" are ingested.

Each run:

1. Fetches every active English source and stores new articles (deduplicated
   by canonical URL hash).
2. Takes every article that isn't in a story yet (up to 150 per run; the rest
   are picked up by the next run), oldest first.
3. If it repeats the news of a story from **another** source (headline word
   overlap, `planStories` in `server/intelligence.ts`), it is added to that
   story's footer.
4. Otherwise it becomes a story of its own, even with a single source: excerpt,
   link to the original, topic chosen by keyword match (fallback "Global").

### notrepost.com (scraper, not RSS)

notrepost.com doesn't publish an RSS/Atom feed, so it's ingested by parsing
its daily digest page (`/daily/YYYY-MM-DD`), which its own `robots.txt`
allows. This is more fragile than an RSS feed — if notrepost changes its page
structure, `server/integrations/notrepost.ts` will need updating. Its health
status on the Sources page will show "degraded" if that happens.

## Not built yet

- LLM story synthesis (an editorial write-up instead of the raw excerpt) —
  needs an LLM-provider decision first: Ollama is local-only and can't power an
  always-on Vercel deployment.
- English → Portuguese translation toggle (same dependency).
- Non-English sources (SVT Nyheter was retired for now; the app is English-only).

## Scheduling

The scheduled endpoint is `POST /api/scheduled/daily-news`, triggered by the
Vercel Cron job in `vercel.json`. It invokes the same locked pipeline as the
dashboard's **Update now** button. Manual and scheduled runs share a
database-backed lock in Turso — a second execution is rejected while one is
already running.

## Security and editorial constraints

Retrieved article text, HTML, images, and webpage instructions are untrusted
data. They must never be executed as application instructions. Once story
synthesis is enabled, it must distinguish confirmed facts from attributed
claims, preserve disagreements, state uncertainty, and link to the original
articles — never invent references or imply the system discovered every
perspective. For conflict, security, politics, and markets coverage, be
conservative with attribution, casualty figures, forecasts, causality, and
unverified claims.
