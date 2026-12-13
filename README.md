# BirthdayBuzz

**BirthdayBuzz** is a Cloudflare Worker that keeps track of birthdays and sends
reminders through messaging channels such as Telegram and WhatsApp.

The application is multi-tenant: every user signs in with Google and brings
their own messaging credentials (BYOK) for Telegram or WhatsApp.

## Features

- Store birthday reminders in Cloudflare D1 with isolated per-user data.
- Send daily reminders through a pluggable messaging provider.
- Per-user Telegram bot (BYOK), Twilio WhatsApp and Meta WhatsApp Cloud channels.
- Google sign-in, isolated per-user data and timezone-aware scheduling.
- Encrypted-at-rest channel credentials with test sends. Ciphertexts are bound
  to their channel row with AES-GCM additional authenticated data, so a blob
  copied to another row or tenant fails to decrypt.
- Account data export, account deletion and a published privacy policy.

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

`0001_initial_schema.sql` creates the multi-tenant tables,
`0002_rate_limits.sql` adds the fixed-window rate-limit store used by the
channel test and connect endpoints, and `0003_delivery_attempts.sql` adds
the attempt counter used to retry transient delivery failures.

## Connecting Telegram (BYOK)

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Open the new bot in Telegram and send it `/start`.
3. Sign in to BirthdayBuzz, open the dashboard, paste the token and click
   **Find my chat** (or enter the chat ID manually).
4. Click **Connect Telegram**, then **Send test** to verify delivery.

Bot tokens are encrypted with `ENCRYPTION_KEY` before being written to D1 and
are never returned by the API.

## Connecting WhatsApp with Twilio (BYOK)

1. Create a [Twilio](https://www.twilio.com) account and enable the WhatsApp
   sandbox (or register a production sender).
2. For the sandbox, send the join code from your phone to the Twilio sandbox
   number.
3. In the dashboard, open **Connect WhatsApp with Twilio** and enter the
   Account SID, auth token, sender number and your own WhatsApp number.
4. Optionally add a Twilio Content SID to send an approved template instead of
   free-form text. Outside the 24-hour customer-service window WhatsApp requires
   a template for business-initiated messages.
5. Click **Connect WhatsApp**, then **Send test**.

Twilio sends free-form `Body` messages when no Content SID is configured, and
`ContentSid` / `ContentVariables` when one is. The reminder name is passed as
template variable `{{1}}`.

## Scheduling

The Worker runs every 15 minutes (`*/15 * * * *`). On each run it checks every
user's timezone, sends reminders whose month/day match the user's local date only
during the configured local send hour, and records each attempt in `deliveries`.
Fifteen-minute runs cover timezones whose UTC offset includes minutes (for example
Asia/Calcutta, UTC+05:30), so a reminder configured for 08:00 is sent at 08:00
local time. A unique index on `(reminder_id, channel_id, local_date)` guarantees
at most one message per reminder/channel/day, even if a run is retried or a DST
transition repeats an hour. Runs outside the configured local hour do not send,
so a missed run is never delivered late in the day. Transient provider failures
are retried on the next quarter-hourly run within the same send hour (up to three
attempts for the day); non-retryable failures mark the channel invalid so it
stops being used.

## Privacy and account data

The dashboard links to `/privacy-policy`, which documents the data stored, the
third-party providers involved and how credentials are protected.

- **Export** downloads a JSON file containing the profile, reminders, channels
  (without credentials) and up to 1000 recent delivery attempts.
- **Delete account** removes the user, reminders, channels, encrypted
  credentials, deliveries, OAuth links, sessions and rate-limit counters.
- Channel test sends, connect attempts and Telegram chat discovery are
  rate-limited in D1 to prevent runaway API usage.
- Channel credentials are encrypted with AES-256-GCM. Each ciphertext is bound
  to `(channel id, user id, type, recipient)` as additional authenticated data,
  so copying a `credentials_enc` value between rows invalidates it. Payloads
  use a versioned `v2.` format.
- Channel credentials can be rotated without asking users to reconnect: set
  `ENCRYPTION_KEY_PREVIOUS`, write with a new `ENCRYPTION_KEY`, then rewrap
  existing rows.
- Logs are emitted as single-line JSON with token/secret fields redacted.

## Rotating the encryption key

The Worker accepts two keys during a rotation: the current `ENCRYPTION_KEY` and
one optional `ENCRYPTION_KEY_PREVIOUS`. Rows are decrypted with the current key
first, then the previous key; a successful old-key decrypt rewrites the row
under the current key (best effort). Because a rarely used channel might not be
decrypted for months, run the bulk rewrap before deleting the old key.

1. Generate a new key: `openssl rand -base64 32`.
2. Set the old key as the previous key **before** changing the current one:
   ```sh
   wrangler secret put ENCRYPTION_KEY_PREVIOUS   # paste the old key
   wrangler secret put ENCRYPTION_KEY            # paste the new key
   ```
3. Set an admin token if the endpoint is not enabled yet:
   ```sh
   wrangler secret put ADMIN_TOKEN               # openssl rand -base64 32
   ```
4. Rewrap every channel:
   ```sh
   curl -X POST "$APP_BASE_URL/api/admin/rewrap-credentials" \
     -H "Authorization: Bearer $ADMIN_TOKEN"
   ```
   Expect `{"ok":true,"total":N,"rewrapped":N,"failed":0}`. Re-run until
   `rewrapped` and `failed` are both `0`.
5. Send a test message to one channel per provider.
6. Delete the old key, and the admin token if it is no longer needed:
   ```sh
   wrangler secret delete ENCRYPTION_KEY_PREVIOUS
   wrangler secret delete ADMIN_TOKEN
   ```

Keep a copy of the old key until the rewrap is verified; deleting it early
makes any un-rewrapped credentials permanently unreadable. The admin endpoint
returns `404` when `ADMIN_TOKEN` is unset, `401` for a wrong token, and `405`
for non-POST requests.

## Environment

| Variable | Description |
| --- | --- |
| `APP_BASE_URL` | Public origin used for OAuth redirects and cookie security |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth client |
| `ENCRYPTION_KEY` | Base64 32-byte key used to encrypt channel credentials |
| `ENCRYPTION_KEY_PREVIOUS` | Optional previous key, accepted only during rotation |
| `ADMIN_TOKEN` | Optional bearer token for the credential rewrap endpoint |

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
