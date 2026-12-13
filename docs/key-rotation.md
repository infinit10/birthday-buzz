# Rotating the channel encryption key

BirthdayBuzz encrypts channel credentials with AES-256-GCM under
`ENCRYPTION_KEY`. A rotation replaces that key without asking users to reconnect
their Telegram, Twilio or Meta accounts.

The Worker supports two keys during a rotation:

| Variable | Purpose |
| --- | --- |
| `ENCRYPTION_KEY` | Current key. All new writes use this key. |
| `ENCRYPTION_KEY_PREVIOUS` | Optional old key. Used only when decryption with the current key fails. |
| `ADMIN_TOKEN` | Bearer token for the bulk rewrap endpoint. Unset disables the endpoint. |

Decryption tries the current key first, then the previous key. When the previous
key succeeds, the row is re-encrypted under the current key on a best-effort
basis. Because a rarely used channel might not be decrypted for months, the
bulk rewrap endpoint is required before the old key can be retired.

## Before you start

- Deploy a Worker version that supports `ENCRYPTION_KEY_PREVIOUS` and
  `POST /api/admin/rewrap-credentials`. This is the version that ships with
  this runbook.
- Keep a copy of the current key in your password manager until the rotation is
  verified. If the old key is lost or deleted too early, any un-rewrapped
  credentials become permanently unreadable and users must reconnect.
- `APP_BASE_URL` must point at the deployment you are rotating.
- At most one previous key is supported. Finish one rotation before starting
  the next.

## Rotation procedure

### 1. Generate the new key

```sh
openssl rand -base64 32
```

Store it temporarily in your password manager or secret manager.

### 2. Configure the old key first

Set the **existing** key as `ENCRYPTION_KEY_PREVIOUS` before changing the
current key:

```sh
wrangler secret put ENCRYPTION_KEY_PREVIOUS   # paste the old key
wrangler secret put ENCRYPTION_KEY            # paste the new key
```

Order matters. If `ENCRYPTION_KEY` is replaced before `ENCRYPTION_KEY_PREVIOUS`
is configured, rows written with the old key cannot be decrypted until the
previous key is added.

### 3. Enable the admin endpoint

```sh
wrangler secret put ADMIN_TOKEN               # openssl rand -base64 32
```

The endpoint returns `404` when `ADMIN_TOKEN` is unset.

### 4. Rewrap every channel

```sh
curl -X POST "$APP_BASE_URL/api/admin/rewrap-credentials" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

Expected response:

```json
{ "ok": true, "total": 12, "rewrapped": 12, "failed": 0 }
```

`rewrapped` counts rows that were using the previous key and were rewritten.
Rows already on the current key are skipped. Re-run the command until both
`rewrapped` and `failed` are `0`:

```json
{ "ok": true, "total": 12, "rewrapped": 0, "failed": 0 }
```

If `failed` is non-zero, inspect the Worker logs for `credential_rewrap_failed`
and `credential_rewrap_run` events. Re-running is safe; the update is
conditional on the ciphertext that was read, so concurrent requests cannot
clobber each other.

### 5. Verify delivery

Use **Send test** on at least one channel per provider in the dashboard, or
send a test request directly:

```sh
curl -X POST "$APP_BASE_URL/api/channels/<channel-id>/test" \
  -H "Cookie: bb_session=<session>"
```

Confirm the message arrives. A successful send proves the credential was
decrypted with the current key after the rewrap.

### 6. Retire the old key

Once the rewrap reports zero remaining rows and test sends pass:

```sh
wrangler secret delete ENCRYPTION_KEY_PREVIOUS
wrangler secret delete ADMIN_TOKEN
```

Keep the retired key in your password manager until you are confident the
rotation is complete. Do not reuse it.

## Rollback

If something goes wrong before the old key is deleted:

1. Set `ENCRYPTION_KEY_PREVIOUS` back to the old key if it was changed.
2. Set `ENCRYPTION_KEY` back to the old key if new writes must stop.
3. Investigate logs and re-run the bulk rewrap once the issue is fixed.

Rolling back after the old key has been deleted is only possible for rows that
were successfully rewrapped under the new key. Do not delete the old key until
the verification steps pass.

## What this does and does not solve

- It allows a leaked or aged key to be retired without user action.
- It does not change the deploy trust boundary: anyone who can deploy the
  Worker can read the current key from the environment.
- Lazy rewrap only happens when a credential is decrypted. Always run the bulk
  endpoint before removing the previous key.
- The rewrap endpoint operates on every channel across all tenants and must be
  protected like any other administrative credential.
