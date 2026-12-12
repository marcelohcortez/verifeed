# Handoff — VeriFeed

> **UPDATE 2026-12-11 — scope reduced and app renamed to VeriFeed.**
> The sections below describe the earlier, broader plan. Current scope: each run
> fetches **one** new English article, finds similar articles in the *other*
> sources, and saves a story = original excerpt + link to the original + footer
> links to the similar articles (`buildNextStory` in `server/pipeline.ts`).
> English only. The LLM synthesis, version-history, update-timeline and
> Portuguese-translation ideas are all parked. SVT Nyheter, GDELT and Reuters
> were retired; The Local Sweden's feed URL is now `feeds.thelocal.com/rss/se`.
> Telegram notifications were removed for now.
> 2026-12-12: a run now saves EVERY new article (not just one); repeats from other
> sources go into the existing story's footer (`buildStories`, `planStories`).
> Repo/folder were renamed `news-aggregator` -> `verifeed`.


Written so a fresh Claude Code session (or Marcelo) can pick this project up
with no prior context. Read this first, then `README.md` and `todo.md` for
the day-to-day reference docs — this file is the narrative of how we got
here and what's still open.

## Where this came from

This project started as a Manus-built app recovered from
`Downloads\bkp\local-sites\news-aggregator` and moved into
`_PROJECTS\news-aggregator`. It had its own git history and a real GitHub
remote (`https://github.com/marcelohcortez/news-aggregator.git`). It was a
"News Intelligence Dashboard": collects articles from multiple sources,
dedupes them, clusters them into stories, and was meant to run an LLM
editorial pass on top.

Marcelo's request when we picked it up: move it into `_PROJECTS`, finish it
for daily use on both desktop and phone, add three new sources
(notrepost.com, thehackernews.com, bleepingcomputer.com), add topic coverage
for tech/IT/AI/Crypto/Global/Europe/Brazil/Portugal (Sweden already
existed), default all news to English with an eventual Portuguese
translation toggle, update the docs, and strip macOS junk files since
development/running will never happen on a Mac again.

## What's been done

- **Moved and cleaned up**: project lives at `_PROJECTS\news-aggregator`.
  All macOS junk (`.DS_Store`, `._*`, including junk copies inside
  `.git/objects/pack/`) deleted. `.project-config.json` (a committed secrets
  file with a real TiDB password, a Manus Forge API key, and an expired git
  token) deleted — Marcelo explicitly approved this.
- **Rewritten for Vercel**: was a long-running Express server; now
  serverless. `api/trpc/[trpc].ts` handles tRPC over
  `nodeHTTPRequestHandler`, `api/scheduled/daily-news.ts` is the cron
  handler, `vercel.json` has build/rewrite/cron config (06:00 UTC daily).
  The same `server/routers.ts` business logic runs unchanged on both the
  Vercel path and local `pnpm dev` (Express) — see README's Architecture
  table.
- **Manus lock-in removed**: deleted OAuth/SDK/heartbeat/storage-proxy/
  data-API/notification/image-gen/voice/map modules, the unused
  MySQL/Drizzle scaffold, and all Manus UI components and analytics tags.
  Persistence is now Turso/libSQL only (`@libsql/client`, raw parameterized
  SQL, schema bootstraps itself).
- **Security fix (found, not requested)**: every `workspace.*` tRPC endpoint
  was `publicProcedure` — anyone on the internet could trigger pipeline runs
  or edit topics/sources with no login. All switched to the existing
  `adminProcedure`.
- **New sources**: The Hacker News and BleepingComputer added as RSS feeds
  (BleepingComputer needs a `user-agent: VeriFeed/1.0 news-research`
  header or it blocks the request — see `server/integrations/rss.ts`).
  notrepost.com has **no RSS feed**, so `server/integrations/notrepost.ts`
  is a custom regex scraper over its daily digest page
  (`notrepost.com/daily/YYYY-MM-DD`) — fragile by nature, will show
  "degraded" on the Sources page if notrepost changes their HTML.
- **New topics**: Technology, Artificial Intelligence, Cybersecurity,
  Global, Europe, Brazil, Portugal added; Bitcoin broadened into Crypto.
  Sweden already existed. Full list is in `server/db.ts`'s `starterTopics`.
- **Desktop + phone**: not a native app — a PWA. `manifest.webmanifest` +
  meta tags added so it installs via "Add to Home Screen" / "Install app".
  The existing responsive Tailwind layout already collapses the sidebar
  into a mobile top bar below 768px (`useIsMobile()`), so no separate
  mobile UI was needed.
- **Story synthesis — deliberately deferred, by Marcelo's own choice**:
  Marcelo does not want Manus or Anthropic used for this, and would prefer
  a local Ollama model eventually. Rather than wire up any LLM provider
  now, stories fall back to **simple mode**
  (`simpleStorySynthesis` in `server/pipeline.ts`): each story just lists
  its source articles' own titles/excerpts, unedited, instead of an AI
  write-up. `synthesizeEnglishStory` is the integration point — it already
  calls a structured-output LLM request (`invokeLLM` from
  `server/_core/llm.ts`) when `BUILT_IN_FORGE_API_KEY` is set, but nothing
  currently sets that key.
  - **Important caveat for whoever picks up the Ollama idea**: Ollama is
    local-only. It can synthesize stories fine if this app runs on
    Marcelo's own machine, but **can't power an always-on Vercel
    deployment** reachable from his phone, since there'd be no running
    Ollama instance to call. That tension needs a decision before this is
    built: either self-host the whole app (not just Ollama) somewhere
    Marcelo's machine or a server he runs can reach it, or use a hosted
    LLM API instead of Ollama once this is actually deployed to Vercel.
- **Portuguese translation toggle — also deferred**: depends on the same
  LLM-provider decision above (translation needs a model call too). Once
  synthesis is wired up, this is meant to be a `translateStory(storyId,
  "pt")` mutation plus a toggle on the Story page — not started.
- **Docs updated**: `README.md` fully rewritten (architecture, env vars,
  deploy steps, PWA install instructions, synthesis/translation status),
  `todo.md` rewritten with a Done/Not-yet-started split, `.env.example`
  replaces the old `ENVIRONMENT_FILES.md`.
- **Verified**: `pnpm check` (tsc, no emit), `pnpm test` (Vitest, 8/8
  passing), and `pnpm build` all green as of the last run.

## What's NOT done / open decisions

1. **The branch isn't pushed.** Everything above is committed on
   `feature/vercel-rewrite-and-sources` (commit `283480e`, 59 files
   changed), not on `main`, and not yet pushed to
   `github.com/marcelohcortez/news-aggregator`. The push was blocked by the
   Claude Code permission system pending Marcelo's explicit go-ahead — ask
   him whether to push now, or he can do it himself:
   ```
   git push -u origin feature/vercel-rewrite-and-sources
   ```
2. **No live infrastructure has been touched.** Nothing has been run
   against a real Turso database or deployed to Vercel yet — this was all
   built and tested locally. `ENABLE_LIVE_INGESTION` is off by default.
3. **LLM provider decision** (see caveat above) — needed before synthesis
   or translation can be built.
4. **Minor, skippable cleanup**: there's a dangling, broken git ref
   (`refs/codex/turn-diffs/checkpoints/...`, left over from a prior Codex
   CLI session) that causes a "Filename too long" error on Windows during
   `git fsck`/`branch -a`. It does **not** block normal push/pull. Deleting
   it was also blocked by the permission system; Marcelo would need to
   either approve it explicitly or remove it himself.
5. Other smaller items are tracked in `todo.md`'s "Not yet started" list
   (story version-history UI polish, a dedicated source-comparison review
   UI, live price feeds — the last one isn't currently planned at all).

## Key facts worth knowing before touching this again

- Admin account: single username/password, scrypt-hashed, seeded via
  `scripts/seed-admin.mjs` (reads the password from stdin, writes only the
  hash to Turso) — see README's "Admin access" section.
- `server/db.ts` imports `@libsql/client` and is the only persistence
  layer; it bootstraps its own schema, no migrations tooling.
- Cookies are set via the `cookie` npm package's `serialize()` (maxAge in
  **seconds**) + `res.setHeader("Set-Cookie", ...)`, specifically so the
  same code works under both Express (local dev) and Vercel's Node runtime
  (no Express-style `.cookie()` helper assumed).
- `vercel.json`'s cron auto-injects `Authorization: Bearer $CRON_SECRET`;
  `api/scheduled/daily-news.ts` accepts that or the legacy
  `x-scheduled-job-secret` header.
