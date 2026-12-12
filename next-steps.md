# Next steps — getting VeriFeed to run

Status: the website is deployed and the Android APK is published under GitHub Releases. The lists below are setup notes for a fresh installation.

## You need to supply

1. **A Turso database.** The app won't start without `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Create a free Turso DB and put the values in a local `.env` (copy `.env.example`). Tables create themselves on first use.
2. **`JWT_SECRET`.** Any long random string.
3. **`ENABLE_LIVE_INGESTION=true`.** Defaults to `false`; with it off a run fetches nothing and builds no story.
4. **An admin account.** Run once, with the Turso variables set:
   `printf '%s' 'PASSWORD' | node scripts/seed-admin.mjs yourname`

## APK (Android)

The project and workflow are in place (see `docs/ANDROID-APP.md`), but **no APK has been built yet** and it cannot be built on this machine (needs Java 21 + Android SDK 36). To get one:

1. Deploy the site (Turso + Vercel).
2. Set the GitHub repository variable `VERIFEED_API_BASE_URL` and the four signing secrets (the key already exists locally in `verifeed-release.keystore` / `verifeed-release-key.txt`, git-ignored; back it up).
3. Push the branch, merge to `main`, run the "Android release" workflow from the Actions tab (test build), or `pnpm release 0.1`.

## Known risks, not yet checked

- **`pnpm dev` on Windows.** The script is `NODE_ENV=development tsx watch ...`, which fails in PowerShell (works in Git Bash). Running `node node_modules/tsx/dist/cli.mjs server/_core/index.ts` with the env vars set works.
- **Matching quality.** Tested on 125 real headlines: only ~8 had a match from another source (real pairs such as BleepingComputer/The Hacker News), so most stories will have an empty footer with the current five sources. Add more overlapping sources or loosen the threshold in `findSimilarArticles`.
- **notrepost scraper.** Fragile by design; not re-verified against the live site.
- **Vercel.** The deployment, serverless functions and cron have never been tried.
- **UI never seen rendered.** The new screens type-check and build, and the data they receive was verified through the API, but nobody has looked at them in a browser yet. Check mobile widths and dark mode first.

## Suggested first run

1. Create the Turso DB and fill in `.env`.
2. Seed the admin account.
3. Start the dev server and sign in.
4. Trigger one manual run and check that a story appears with the original link and footer links.
5. Check the Sources page for any feed showing "degraded".
6. Then deploy to Vercel and set the same env vars (plus `CRON_SECRET` = `SCHEDULED_JOB_SECRET`).

## Still open

- Parked: LLM story synthesis, English to Portuguese translation. `server/_core/llm.ts` is unused until an LLM is chosen.
- Later: share a VeriFeed link with a temporary access code instead of the publisher's link (`shareUrlFor` in `client/src/verifeed/components/ShareMenu.tsx`).
- Login limit: 5 wrong passwords per hour per address (50 per hour overall). If you lock yourself out, wait an hour, or delete the rows in the `loginAttempts` table in Turso.
- Logging out does not revoke a token that was already copied from a device; changing the password does.
