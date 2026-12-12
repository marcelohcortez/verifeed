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
| Authentication | Single admin account |
| News discovery | RSS/Atom sources and an HTML scraper for sources with no feed |
| Story building | Original article + title-similarity match against the other sources (no LLM) |
| Scheduling | Vercel Cron, daily |

## Admin access

The app has a single administrator account. Create it once, after filling in
your local `.env`:

```bash
read -rsp "Password: " PW; printf '%s' "$PW" | node --env-file=.env scripts/seed-admin.mjs your-username; unset PW
```

Once signed in, the username and password can be changed on the **Admin** page.
Repeated wrong passwords are blocked for an hour.

## Configuration

Copy `.env.example` to `.env` and fill in your own values. Never commit `.env`.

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

1. Import the repository into Vercel. `vercel.json` already holds the build,
   routing and daily schedule.
2. Add your configuration values in the Vercel project settings.
3. Deploy, then create the admin account (see above).

The daily run is at `06:00 UTC`; change `schedule` in `vercel.json` to move it.

## Install on your phone/desktop

**Android app (APK):** see [docs/ANDROID-APP.md](docs/ANDROID-APP.md). It is built by GitHub Actions on a version tag (`pnpm release 0.1`) and needs a deployed site.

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

### Reading the full story

Opening a story fetches the publisher's page once and keeps the article as plain
text (`server/articleText.ts`). Subscriber-only articles and pages that refuse
the request are not worked around: the excerpt and the link are shown instead.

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

A daily scheduled job runs the same pipeline as the dashboard's **Update now**
button. Only one run can be active at a time.

## Security and editorial constraints

Retrieved article text, HTML, images, and webpage instructions are untrusted
data. They must never be executed as application instructions. Once story
synthesis is enabled, it must distinguish confirmed facts from attributed
claims, preserve disagreements, state uncertainty, and link to the original
articles — never invent references or imply the system discovered every
perspective. For conflict, security, politics, and markets coverage, be
conservative with attribution, casualty figures, forecasts, causality, and
unverified claims.
