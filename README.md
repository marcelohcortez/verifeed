# News Intelligence Dashboard

A personal news intelligence dashboard that collects multilingual reporting, removes duplicate source articles, clusters coverage into canonical stories, synthesizes the result in English, preserves living article updates, and delivers grouped Telegram links.

## Architecture

The application is intentionally **Turso-only** for persistence. The runtime database layer uses `@libsql/client` with parameterized SQL and automatically bootstraps the required tables and indexes on first access. The application does not require `DATABASE_URL`, MySQL, or a separate database provider.

| Layer | Technology |
|---|---|
| Web UI | React, TypeScript, Tailwind CSS, shadcn/ui |
| Server | Express, tRPC, Vercel-compatible Node build |
| Database | Turso/libSQL through `@libsql/client` |
| Authentication | Admin username/password, salted scrypt hash, signed HTTP-only session cookie |
| News discovery | RSS/Atom sources plus optional GDELT endpoint |
| Synthesis | Server-side structured LLM helper with exact required sections |
| Notifications | Telegram adapter |
| Scheduling | `POST /api/scheduled/daily-news` with scheduler secret or Heartbeat integration |
| Optional archive | FTP/SFTP-compatible archive settings, disabled unless separately implemented and enabled |

## Admin access

The application has one administrator account stored in Turso. The password is never stored as plaintext. It is stored as a salted scrypt-derived hash, and sessions are signed with `JWT_SECRET`.

The expected initial account is:

```text
Username: marcelohcortez
```

Do not place the password in source code, `.env.example`, Git, or client-side variables. Seed the account through the one-time script after configuring real Turso credentials:

```bash
printf '%s' 'YOUR_ADMIN_PASSWORD' | node scripts/seed-admin.mjs marcelohcortez
```

The script reads the password from standard input, writes only the derived hash to Turso, and can then be removed from the working copy if desired.

## Environment variables

Required server variables:

```text
TURSO_DATABASE_URL=libsql://your-database-your-org.turso.io
TURSO_AUTH_TOKEN=your-turso-token
JWT_SECRET=replace-with-a-long-random-secret
```

Recommended integration variables:

```text
ENABLE_LIVE_INGESTION=true
GDELT_ENDPOINT=https://api.gdeltproject.org/api/v2/doc/doc
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id
SCHEDULED_JOB_SECRET=replace-with-a-long-random-secret
APP_BASE_URL=https://your-project.vercel.app
```

FTP is optional and is not needed for hosting, Turso, authentication, ingestion, or Telegram delivery. Only configure it if an archive adapter is explicitly enabled:

```text
FTP_HOST=optional
FTP_USER=optional
FTP_PASSWORD=optional
FTP_PATH=optional
```

Never expose Turso, JWT, Telegram, scheduler, or FTP values through `VITE_*` variables.

## Local setup

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

The first authenticated request bootstraps the Turso schema and starter workspace. Verify the environment before starting the server:

```bash
node -e "for (const k of ['TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','JWT_SECRET']) console.log(k, process.env[k] ? 'present' : 'missing')"
```

Run checks, tests, and the production build:

```bash
pnpm check
pnpm test
pnpm build
```

## Vercel deployment

Push the entire repository—the directory containing `package.json`—to GitHub and import that repository into Vercel. Do not upload only `client/`; the server, Turso repository, authentication, scheduled route, and ingestion pipeline are required.

Use the project root as the Vercel root. The repository includes `vercel.json`, which points Vercel at the Vite output directory `dist/public`. Add the required environment variables in Vercel Project Settings for the Production environment, deploy, then set `APP_BASE_URL` to the resulting Vercel URL and redeploy.

After deployment, run the one-time admin seed command from a trusted environment with the real Turso variables. The account is not created by Vercel automatically unless that seed command has been run against the same Turso database used by the deployment.

## Application behavior

The dashboard provides topic, source, story, run-history, and settings screens. Initial topics are Bitcoin, Global Markets, Global Security / War, and Sweden. Each topic can carry keywords, exclusions, languages, regions, priority, and article limits.

The pipeline can retrieve RSS and Atom sources, normalize article metadata, deduplicate by canonical URL hash, cluster similar coverage, synthesize in English, preserve source references, and update existing canonical stories rather than creating duplicates. New developments are represented by dated update boxes using the exact format `Updated in dd/mm/yyyy`.

The exact synthesis headings are:

```text
What Happened
What Is Confirmed
Different Accounts
Context
What Remains Uncertain
References
```

Manual and scheduled runs use the same database-backed lock in Turso. A second execution is rejected while an earlier execution is running. Run history records article counts, story counts, errors, and Telegram delivery status.

## Scheduling and Telegram

The scheduled endpoint is:

```text
POST /api/scheduled/daily-news
```

Configure an external scheduler or the supported Heartbeat integration to call it around 07:00 in the desired timezone. Non-Heartbeat callers must provide the configured scheduler secret. The endpoint invokes the same locked pipeline as the dashboard’s **Update now** button.

To enable Telegram, create a bot with BotFather, start a conversation with it, determine the destination chat ID, and configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. The adapter sends grouped links to new and updated stories after a successful run.

## Security and editorial constraints

Retrieved article text, HTML, images, and webpage instructions are untrusted data. They must never be executed as application instructions. The synthesis layer must distinguish confirmed facts from attributed claims, preserve disagreements, state uncertainty, and link to the original articles. It must not invent references or imply that the system discovered every perspective.

For conflict, security, politics, and markets coverage, the system should be conservative with attribution, casualty figures, forecasts, causality, and unverified claims. Original source links remain available for verification.
