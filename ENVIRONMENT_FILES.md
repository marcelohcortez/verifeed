# Environment file setup

The managed workspace keeps secret-bearing `.env` files under platform configuration control. The following structure is the intended content for `.env.local`, `.env.dev`, and `.env.prod`; copy it locally when working outside the managed workspace. All three filenames are ignored by `.gitignore`. Turso is the only database configuration; FTP/SFTP is optional and is used only for archives or backups.

```dotenv
JWT_SECRET=replace-with-a-long-random-local-secret
TURSO_DATABASE_URL=libsql://example-news-synthesis.turso.io
TURSO_AUTH_TOKEN=mock_turso_auth_token_change_me
TELEGRAM_BOT_TOKEN=mock_telegram_bot_token_change_me
TELEGRAM_CHAT_ID=mock_telegram_chat_id_change_me
APP_BASE_URL=http://localhost:3000 //change for the real one
ENABLE_LIVE_INGESTION=false
SCHEDULED_JOB_SECRET=mock_scheduler_secret_change_me
NEWS_API_KEY=mock_news_api_key_change_me
GDELT_ENDPOINT=https://api.gdeltproject.org/api/v2/doc/doc
# Optional FTP/SFTP archive settings. Leave blank if archival export is not enabled.
# FTP_HOST=ftp.example.test
# FTP_USER=mock_ftp_user
# FTP_PASSWORD=mock_ftp_password_change_me
# FTP_PATH=/news-digests
```

`APP_BASE_URL` is optional during local preview. The runtime falls back to `http://localhost:3000` when it is not present. Replace all mock values before enabling live ingestion, Telegram delivery, or production Turso access.
