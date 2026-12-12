# VeriFeed Android app (APK)

Same approach as Morrow (finance app) and KeepTrack (todo app): the web app is wrapped with Capacitor and a signed APK is built by GitHub Actions on a version tag.

## How it works

- **One codebase.** The website and the phone app are the same React app. `capacitor.config.ts` points Capacitor at `dist/public`, and `cap sync android` copies the build into `android/`.
- **App id `se.marcelohcortez.verifeed`, name VeriFeed.** The id cannot change after the first release without becoming a different app.
- **The phone talks to the deployed site.** Inside the app there is no server of its own. The build is made with `VITE_API_BASE_URL=https://<your-deployment>`, and every API call (`client/src/lib/native.ts`, `client/src/main.tsx`) goes there.
- **Sign-in uses a bearer token on the phone.** The website keeps its httpOnly cookie. The app's origin is `https://localhost`, so a cookie to the Vercel domain is a third-party cookie and unreliable in a WebView. `auth.login` returns the same session token when asked (`includeToken`), the app stores it on the device and sends `Authorization: Bearer`. The server accepts either (`server/_core/context.ts`).
- **CORS.** `server/_core/cors.ts` allows only the app's origins (`https://localhost`, `http://localhost`, `capacitor://localhost`), never credentials. More origins: `CORS_ALLOWED_ORIGINS` (comma-separated).
- **Routing.** The app routes by hash (`#/stories`) because it serves local files; the website uses normal paths.
- **Backups off** (`allowBackup="false"`), so a restored backup cannot bring back a stale login.
- **Not in the app:** fingerprint sign-in, push notifications, offline reading. The app needs a connection.

## Updating from inside the app

The Android app checks this repository's latest GitHub Release when it opens, and from Settings, About, "Check for updates". If the release is newer and has an APK, it offers the download (`client/src/lib/appUpdate.ts`, same as Morrow and KeepTrack). Only links into this repository's releases are trusted.

**This needs the repository to be public.** While it is private GitHub answers 404 and the app finds no update.

To ship an update: commit your changes on `main`, then run `node scripts/release.mjs 0.2`. The phone offers it once the workflow has finished.

## Versioning

`package.json` holds the version (currently `0.1.0`). Tags and APK names use the short form: `v0.1`, `v0.2.1`, `verifeed-0.1.apk`. The Android version code is `major*10000 + minor*100 + patch` (0.1 = 100, 0.2 = 200, 0.2.1 = 201, 1.0 = 10000), so minor and patch must stay at 99 or less. Rules live in `scripts/lib/version.mjs` and are tested.

## One-time setup (not done yet)

1. **Deploy the site** (Vercel + Turso, see README). The APK is useless without it.
2. **Repository variable** (GitHub: Settings, Secrets and variables, Actions, Variables):
   `VERIFEED_API_BASE_URL` = the deployed site, e.g. `https://verifeed.vercel.app`, no trailing slash.
3. **Repository secrets**, from `verifeed-release-key.txt` in the project root:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | `base64 -w0 verifeed-release.keystore` |
   | `ANDROID_KEYSTORE_PASSWORD` | store password from the key file |
   | `ANDROID_KEY_ALIAS` | `verifeed` |
   | `ANDROID_KEY_PASSWORD` | key password from the key file |

   With the GitHub CLI: `gh secret set ANDROID_KEYSTORE_PASSWORD` (it prompts), and `base64 -w0 verifeed-release.keystore | gh secret set ANDROID_KEYSTORE_BASE64`.
4. **Back up `verifeed-release.keystore` and `verifeed-release-key.txt`** somewhere private. Both are git-ignored. If the key is lost, installed copies can never be updated; a new key means uninstalling and reinstalling.

## Building an APK

- **Test build (no Release):** GitHub, Actions tab, "Android release", Run workflow. Download the APK from the run's artifacts (kept 30 days).
- **Release:** merge to `main`, then in the project root `pnpm release 0.1` (use `--dry-run` first). It checks you are on a clean, up-to-date `main`, bumps `package.json` if needed, tags `v0.1`, and pushes. The workflow type-checks, tests, builds, signs, verifies the signature and attaches `verifeed-0.1.apk` to a GitHub Release.
- **Installing:** download the APK on the phone and open it; allow "install unknown apps" for the browser when asked. The repository is private, so downloading a Release needs you to be signed in to GitHub on the phone.

## Why it is built in CI

Capacitor 8 needs Java 21 and the Android SDK (platform 36). This machine has Java 17 and only platform 34, so the APK is built on GitHub's runners, as for the other two apps.

## Local commands

- `pnpm android:sync` builds the web app and copies it into `android/` (needs `VITE_API_BASE_URL` set to build a usable phone bundle).
- `pnpm android:assets` regenerates the launcher icons and splash from `assets/` (sources are the PWA icons).
- Do not hand-edit `android/capacitor.settings.gradle` or `android/app/capacitor.build.gradle`; `cap sync` rewrites them.
