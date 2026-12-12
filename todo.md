# Project TODO

## Done
- [x] Dashboard layout with sidebar navigation for topics, stories, sources, run history, and settings
- [x] Topic management: create, edit, pause, prioritize, and delete topics
- [x] Topics: Crypto, Global Markets, Global Security/War, Technology, Artificial Intelligence, Cybersecurity, Global, Europe, Brazil, Portugal, Sweden
- [x] Source management for RSS/Atom feeds, The Local Sweden, BBC, The Hacker News, BleepingComputer, and an HTML-scrape source (notrepost.com)
- [x] Source health tracking and last-retrieval status
- [x] Turso-compatible persistence model and schema bootstrap
- [x] Manual "Update now" execution, and a daily Vercel Cron trigger
- [x] VeriFeed core flow: show every new article; coverage from other sources is linked in the footer (English only)
- [x] Strict database-backed run-lock preventing concurrent pipeline executions
- [x] Source article ingestion and normalization across RSS and the custom scraper
- [x] Deterministic deduplication and similar-article matching (`server/intelligence.ts`)
- [x] Story page: original article, link to the original, footer of similar articles from other sources
- [x] Run history with counts and errors
- [x] Single-admin username/password auth, scrypt-hashed, session cookie
- [x] Every `workspace.*` endpoint requires the admin session (was previously public — fixed)
- [x] Rewritten as Vercel serverless functions (`api/trpc/[trpc].ts`, `api/scheduled/daily-news.ts`) instead of a long-running Express server
- [x] Removed all Manus-platform-specific code (OAuth, SDK, heartbeat scheduler, storage proxy, debug collector, analytics) and the unused MySQL/Drizzle scaffold
- [x] PWA manifest + icons so the app installs on desktop and phone
- [x] Vitest coverage for dedup, clustering, similar-article matching, topic picking, password auth, logout cookie clearing

## Not yet started
- [ ] LLM-powered English story synthesis (stories currently show the original article's raw excerpt). Needs an LLM provider decision first (self-hosted Ollama vs. a hosted API).
- [ ] English → Portuguese translation toggle on stories (depends on the same LLM decision above)
- [ ] Tune the similarity threshold against real feeds
- [ ] Live crypto/stock price feeds, Revolut/Nordea/Coinbase integrations — never implemented, not currently planned
- [ ] Verify an actual Turso project + Vercel deployment end-to-end (built and unit-tested locally, not yet run against live infra)
