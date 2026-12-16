# Creating a Telegram bot token

BirthdayBuzz uses your own Telegram bot (BYOK) to send birthday reminders.
The bot token is stored encrypted with `ENCRYPTION_KEY` and is never returned
by the API.

## 1. Create a bot

1. Open Telegram and start a chat with [@BotFather](https://t.me/BotFather).
2. Send `/newbot`.
3. Choose a display name (for example, `Birthday Reminders`).
4. Choose a username; it must be unique and end with `bot` (for example,
   `yourname_birthday_bot`).
5. Copy the token BotFather returns. It looks like:

   ```text
   1234567890:AAExampleTokenValue
   ```

## 2. Start the bot

Open the chat with your new bot and send `/start`. Telegram needs this before
the bot can message you, and BirthdayBuzz uses the recent chat to help find
your chat ID.

## 3. Connect it in BirthdayBuzz

1. Open the dashboard and go to **Channels**.
2. Expand **Connect Telegram**.
3. Paste the bot token.
4. Click **Find my chat**, or enter your numeric chat ID manually.
5. Optionally give the channel a label, then click **Connect Telegram**.
6. Click **Send test** and confirm the message arrives in Telegram.

## Security

- Treat the bot token like a password. Anyone with it can control the bot.
- Do not paste the token into chats, screenshots, or commit it to git.
- If the token leaks, message `/revoke` to BotFather, choose the bot, and
  replace the token in BirthdayBuzz with the new one.
- To stop using the bot, remove the channel in BirthdayBuzz and optionally
  delete or revoke the bot through BotFather.

## Troubleshooting

- **Invalid bot token** — check for extra spaces or missing characters; if
  unsure, use `/revoke` in BotFather to issue a fresh token.
- **No chats found** — open your bot's chat, send `/start`, wait a few seconds,
  and click **Find my chat** again. You can also paste your chat ID manually.
- **Test message fails** — make sure you have started the bot chat and that
  the bot has not been blocked.
