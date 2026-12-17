# BirthdayBuzz

**BirthdayBuzz** is a Cloudflare Worker that keeps track of birthdays and sends
reminders through messaging channels such as Telegram and WhatsApp.

The project is being converted from a single-user deployment to a multi-tenant
application where every user brings their own messaging credentials (BYOK).

## Features

- Store birthday reminders in Cloudflare D1.
- Send daily reminders through a pluggable messaging provider.
- Per-user Telegram bot (BYOK); WhatsApp (BYOK) channels _(in progress)_.
- Google sign-in, isolated per-user data and timezone-aware scheduling.
- Encrypted-at-rest channel credentials with test sends.

## Tech Stack

- **Cloudflare Workers** + **D1** (SQLite)
- **Google OAuth** for sign-in
- **Telegram Bot API** and **Twilio / Meta WhatsApp APIs** via a provider layer
- **Vitest** with `@cloudflare/vitest-pool-workers`

## Local Development

### Install dependencies

```sh
npm install
```

### Configure secrets

```sh
cp .dev.vars.example .dev.vars
```

Fill in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and a 32-byte base64
`ENCRYPTION_KEY` generated with `openssl rand -base64 32`.

Register this authorised redirect URI in the Google Cloud console:

```
<APP_BASE_URL>/auth/google/callback
```

For local development use `http://localhost:8787/auth/google/callback`.
Set `APP_BASE_URL` in `wrangler.json` (production) or `.dev.vars` (local) to
match.

### Apply database migrations

```sh
npm run db:migrate:local
```

### Run

```sh
npm run dev
```

### Tests

```sh
npm test
npm run typecheck
```

## Database migrations

Migrations live in `migrations/` and are applied with Wrangler:

```sh
npm run db:migrate:local    # local D1
npm run db:migrate:remote   # production D1
```

## Connecting Telegram (BYOK)

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Open the new bot in Telegram and send it `/start`.
3. Sign in to BirthdayBuzz, open the dashboard, paste the token and click
   **Find my chat** (or enter the chat ID manually).
4. Click **Connect Telegram**, then **Send test** to verify delivery.

Bot tokens are encrypted with `ENCRYPTION_KEY` before being written to D1 and
are never returned by the API.

## Scheduling

The Worker runs every 15 minutes (`*/15 * * * *`). On each run it checks every
user's timezone, sends reminders whose month/day match the user's local date only
during the configured local send hour, and records each attempt in `deliveries`.
Fifteen-minute runs cover timezones whose UTC offset includes minutes (for example
Asia/Calcutta, UTC+05:30), so a reminder configured for 08:00 is sent at 08:00
local time. A unique index on `(reminder_id, channel_id, local_date)` guarantees
at most one message per reminder/channel/day, even if a run is retried or a DST
transition repeats an hour. Runs outside the configured local hour do not send,
so a missed run is never delivered late in the day.

## Environment

| Variable | Description |
| --- | --- |
| `APP_BASE_URL` | Public origin used for OAuth redirects and cookie security |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth client |
| `ENCRYPTION_KEY` | Base64 32-byte key used to encrypt channel credentials |

## Deployment

```sh
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put ENCRYPTION_KEY
npm run db:migrate:remote
npm run deploy
```

---

Feel free to contribute or raise issues for improvements!
