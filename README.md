# TESSA DOWNLOADER BOT

A standalone Telegram media downloader powered by the Hoon JS API and Hoon Python API. This repository is separate from the existing TESSA Telegram bot.

## Supported links

- TikTok — Hoon Python API: `/api/tiktok/stream`
- Facebook — Hoon Python API: `/api/facebook/download`
- Instagram — Hoon Python API: `/instagram/video` and `/instagram/image`
- YouTube — Hoon Python API: `POST /download`
- Pinterest — Hoon JS API: `/api/download/mp4`
- SoundCloud — Hoon JS API: `/soundcloud/download`

The bot sends the downloaded media back to the same Telegram chat. Private or login-protected media may not be available from the APIs.

## Requirements

- Node.js 24+
- Telegram bot token from BotFather
- Shared `API_KEY` configured on both Hoon API services

## Run locally

```bash
npm ci
cp .env.example .env
# Set TELEGRAM_BOT_TOKEN and API_KEY in .env
npm start
```

## Render deployment

This repository includes `render.yaml` for a background worker. Create a new Render service from this repository and add these secrets in the Render environment:

- `TELEGRAM_BOT_TOKEN`
- `API_KEY`

The API base URLs are configured to the current Hoon deployments by default. No API key or Telegram token is stored in Git.

## Commands

- `/start` — Welcome
- `/help` — Usage instructions
- `/about` — Bot information
- `/ping` — Status check

## Configuration

See [.env.example](.env.example). Set `MAX_FILE_SIZE_MB` lower or higher according to the Telegram Bot API upload limit and your hosting resources.
