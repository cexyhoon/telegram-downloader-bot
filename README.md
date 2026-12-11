# Hoon Universal Telegram Downloader Bot

Standalone Telegram downloader bot. It uses the Hoon Universal Downloader API first for any public HTTP(S) media URL, then falls back to the existing Hoon Python/JS API routes for known platforms if the universal API fails.

## Engines
- Primary: `https://hoon-universal-downloader-api.onrender.com/download`
- Fallback: existing Hoon Python API (TikTok, Facebook, Instagram, YouTube)
- Fallback: existing Hoon JS API (Pinterest, SoundCloud)

## Commands
- `/start` — Welcome
- `/help` — Usage
- `/about` — Bot info
- `/ping` — Bot status
- `/engines` — Check yt-dlp, Streamlink and FFmpeg availability

## Environment
Required:
- `TELEGRAM_BOT_TOKEN`
- `UNIVERSAL_API_KEY` — must match the `API_KEY` configured on the Universal Downloader Render service

Optional:
- `API_KEY` — legacy Hoon JS/Python API key and fallback for UNIVERSAL_API_KEY if the same secret is intentionally shared
- `UNIVERSAL_API_URL` — defaults to the Hoon Universal Downloader URL
- `JS_API_URL`, `PYTHON_API_URL`
- `MAX_FILE_SIZE_MB` — defaults to 48 MB for Telegram upload
- `DOWNLOAD_TIMEOUT_MS` — defaults to 240000

## Deploy
Deploy this repository as a Render Background Worker with `npm ci` and `npm start`. Add the environment variables above in Render. Never commit bot tokens or API keys.

Only download media you own or are authorized to save. Private/login-protected content, DRM, and access-control bypass are not supported. Extractor availability changes; a listed site is not a guarantee that every link will work.
