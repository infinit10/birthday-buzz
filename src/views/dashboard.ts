/**
 * Dashboard shell. User-specific data is loaded from the JSON API at runtime,
 * so no user content is interpolated into this HTML string.
 */
import { baseStyles, themeHead, themeToggleButton, themeToggleScript } from './theme';

const dashboardStyles = `
.app-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--bg-elevated);
  border-bottom: 1px solid var(--border);
}
.app-header-inner {
  max-width: 1240px;
  margin: 0 auto;
  padding: 0.7rem clamp(1rem, 4vw, 2rem);
  display: flex;
  align-items: center;
  gap: 1rem;
}
.user-chip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  max-width: 24rem;
  font-size: 0.85rem;
  color: var(--muted);
}
.user-chip span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 0 4px var(--success-soft);
  flex: none;
}

.app-main {
  max-width: 1240px;
  margin: 0 auto;
  padding: clamp(1.4rem, 3vw, 2.4rem) clamp(1rem, 4vw, 2rem) 5rem;
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  gap: clamp(1.2rem, 3vw, 2.4rem);
  align-items: start;
}

.sidebar { position: sticky; top: 5rem; display: grid; gap: 0.3rem; }
.sidebar-title {
  padding: 0 0.75rem 0.35rem;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.55rem 0.75rem;
  border-radius: 10px;
  color: var(--text-soft);
  font-size: 0.9rem;
  font-weight: 600;
}
.nav-link svg { width: 17px; height: 17px; color: var(--muted); flex: none; }
.nav-link:hover { background: var(--surface-muted); color: var(--text); text-decoration: none; }
.nav-link.active { background: var(--accent-soft); color: var(--accent); }
.nav-link.active svg { color: var(--accent); }
.sidebar-card {
  margin-top: 0.9rem;
  padding: 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 0.78rem;
  color: var(--muted);
  line-height: 1.45;
}
.sidebar-card strong { display: block; margin-bottom: 0.15rem; color: var(--text); font-size: 0.85rem; }

.content { display: grid; gap: clamp(1.3rem, 2.5vw, 1.9rem); min-width: 0; }
.panel { padding: clamp(1.05rem, 2.2vw, 1.5rem); }
.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.35rem;
}
.panel-head h2 { font-size: 1.22rem; }

.form-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) 92px 108px;
  gap: 0.75rem;
  align-items: end;
  margin-top: 1.1rem;
}
.form-grid .wide { grid-column: 1 / -1; }
.channel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  align-items: end;
}
.channel-grid .wide { grid-column: 1 / -1; }
.channel-grid .actions-row { grid-column: 1 / -1; }
.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) 140px auto;
  gap: 0.75rem;
  align-items: end;
  margin-top: 1.1rem;
}
.settings-hint { margin-top: 0.55rem; }
.actions-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.discover-row { display: flex; gap: 0.55rem; align-items: center; flex-wrap: wrap; }
.discover-row select { max-width: 320px; }

.data-list { list-style: none; margin: 1.1rem 0 0; padding: 0; display: grid; gap: 0.55rem; }
.data-list li {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.72rem 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.data-list li:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
.data-main { min-width: 0; flex: 1; }
.data-name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-weight: 650;
}
.data-meta { color: var(--muted); font-size: 0.84rem; overflow-wrap: anywhere; }
.data-notes { margin-top: 0.15rem; color: var(--muted); font-size: 0.84rem; overflow-wrap: anywhere; }

.date-chip {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 13px;
  background: var(--accent-soft);
  color: var(--accent);
  line-height: 1;
}
.date-chip .m { font-size: 0.6rem; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; }
.date-chip .d { font-size: 1.08rem; font-weight: 800; }
.year-chip {
  padding: 0.05rem 0.42rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--muted);
  font-size: 0.68rem;
  font-weight: 700;
}

.channel-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 13px;
  background: var(--accent-soft);
  color: var(--accent);
}
.channel-icon svg { width: 20px; height: 20px; }

.row-actions { display: flex; gap: 0.4rem; flex: none; }
.row-actions button {
  padding: 0.38rem 0.7rem;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-soft);
  font-size: 0.8rem;
  font-weight: 600;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.row-actions button:hover { background: var(--surface-muted); color: var(--text); }
.row-actions .delete { color: var(--danger); border-color: var(--danger-soft); }
.row-actions .delete:hover { background: var(--danger-soft); }
.row-actions button:disabled { opacity: 0.55; cursor: not-allowed; }

.card.empty-state, .card.empty-block { margin-top: 1.1rem; }

.steps { margin: 1.1rem 0 0; padding-left: 1.1rem; display: grid; gap: 0.35rem; color: var(--muted); font-size: 0.88rem; }
.steps code {
  padding: 0.08rem 0.34rem;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface-muted);
  color: var(--text);
  font-family: var(--mono);
  font-size: 0.86em;
}

details.channel-setup {
  margin-top: 0.7rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surface);
}
details.channel-setup > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  background: var(--surface-muted);
  color: var(--text);
  font-size: 0.9rem;
  font-weight: 650;
  cursor: pointer;
  list-style: none;
}
details.channel-setup > summary::-webkit-details-marker { display: none; }
details.channel-setup > summary::after {
  content: '+';
  color: var(--muted);
  font-size: 1.1rem;
  font-weight: 600;
  line-height: 1;
}
details.channel-setup[open] > summary { border-bottom: 1px solid var(--border); }
details.channel-setup[open] > summary::after { content: '\\2212'; }
.channel-setup-body { padding: 1rem; }
.channel-setup-body .hint { margin-bottom: 0.85rem; }

.account-actions { display: flex; flex-wrap: wrap; gap: 0.55rem; margin-top: 1rem; }
.export-link { text-decoration: none; }

.app-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.5rem;
  color: var(--muted);
  font-size: 0.82rem;
}
.app-footer div { display: flex; gap: 1rem; }
.app-footer a { color: var(--muted); }
.app-footer a:hover { color: var(--text); }

@media (max-width: 900px) {
  .app-main { grid-template-columns: 1fr; }
  .sidebar {
    position: sticky;
    top: 3.7rem;
    z-index: 30;
    display: flex;
    gap: 0.35rem;
    overflow-x: auto;
    padding: 0.45rem 0;
    margin: -0.45rem 0 0;
    background: var(--bg);
    scrollbar-width: none;
  }
  .sidebar::-webkit-scrollbar { display: none; }
  .sidebar-title, .sidebar-card { display: none; }
  .nav-link { white-space: nowrap; padding: 0.45rem 0.7rem; }
  .nav-link svg { width: 15px; height: 15px; }
  .channel-grid, .settings-grid { grid-template-columns: 1fr; }
  .settings-grid .actions-row { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .user-chip { display: none; }
  .form-grid { grid-template-columns: 1fr 1fr; }
  .form-grid .wide { grid-column: 1 / -1; }
  .data-list li { align-items: flex-start; flex-wrap: wrap; }
  .row-actions { width: 100%; justify-content: flex-end; }
  .app-footer { flex-direction: column; align-items: flex-start; }
}
`;

const brandMark = `<span class="brand-mark" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z"/><path d="M3 7h18v3H3z"/><path d="M12 7v13"/><path d="M12 7C9.5 7 8 5.7 8 4a2 2 0 0 1 4 0c0 1.7-1.5 3-4 3Z"/><path d="M12 7c2.5 0 4-1.3 4-3a2 2 0 0 0-4 0c0 1.7 1.5 3 4 3Z"/></svg>
</span>`;

const iconCalendar = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>`;
const iconChannels = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-9.4 9.4"/><path d="M21 3 14 21l-2.4-8.6L3 10 21 3Z"/></svg>`;
const iconClock = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.9"/></svg>`;
const iconUser = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`;

export default `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard - BirthdayBuzz</title>
  ${themeHead}
  <style>${baseStyles}${dashboardStyles}</style>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="app-header">
    <div class="app-header-inner">
      <a class="brand" href="/dashboard">${brandMark}<span>BirthdayBuzz</span></a>
      <div class="header-actions">
        <span class="user-chip"><span class="user-dot" aria-hidden="true"></span><span id="user-label">Loading…</span></span>
        ${themeToggleButton}
        <form action="/auth/logout" method="post" style="margin:0">
          <button class="btn btn-secondary btn-sm" type="submit">Sign out</button>
        </form>
      </div>
    </div>
  </header>

  <div class="app-main" id="main">
    <nav class="sidebar" aria-label="Dashboard sections">
      <span class="sidebar-title">Dashboard</span>
      <a class="nav-link active" href="#reminders">${iconCalendar}<span>Reminders</span></a>
      <a class="nav-link" href="#channels">${iconChannels}<span>Channels</span></a>
      <a class="nav-link" href="#schedule">${iconClock}<span>Schedule</span></a>
      <a class="nav-link" href="#account">${iconUser}<span>Account</span></a>
      <div class="sidebar-card">
        <strong>Sent daily</strong>
        One reminder per birthday, at your chosen hour in your timezone.
      </div>
    </nav>

    <main class="content">
      <section id="reminders" class="card panel section">
        <div class="panel-head">
          <div>
            <p class="eyebrow">People</p>
            <h2>Birthday reminders</h2>
          </div>
          <span class="count" id="reminder-count">0</span>
        </div>
        <p class="hint">Add the people you never want to forget. Reminders are sent in your configured timezone.</p>

        <form class="form-grid" id="reminder-form" autocomplete="off">
          <label class="field wide">
            <span>Name</span>
            <input name="name" id="field-name" maxlength="100" required placeholder="Ada Lovelace" />
          </label>
          <label class="field">
            <span>Month</span>
            <select name="month" id="field-month" required>
              <option value="1">January</option><option value="2">February</option>
              <option value="3">March</option><option value="4">April</option>
              <option value="5">May</option><option value="6">June</option>
              <option value="7">July</option><option value="8">August</option>
              <option value="9">September</option><option value="10">October</option>
              <option value="11">November</option><option value="12">December</option>
            </select>
          </label>
          <label class="field">
            <span>Day</span>
            <input name="day" id="field-day" type="number" min="1" max="31" required placeholder="10" />
          </label>
          <label class="field">
            <span>Year</span>
            <input name="year" id="field-year" type="number" min="1900" max="2100" placeholder="Optional" />
          </label>
          <label class="field wide">
            <span>Notes <span class="field-hint">optional</span></span>
            <input name="notes" id="field-notes" maxlength="500" placeholder="Gift ideas, favourite cake…" />
          </label>
          <div class="actions-row wide">
            <button class="btn btn-primary" type="submit" id="submit-button">Add reminder</button>
            <button class="btn btn-ghost" type="button" id="cancel-button" hidden>Cancel</button>
          </div>
        </form>

        <ul class="data-list" id="reminder-list"></ul>
        <div class="card empty-state" id="empty-state" hidden>
          <strong>No reminders yet</strong>
          <span>Add your first birthday above and it will show up here.</span>
        </div>
      </section>

      <section id="channels" class="card panel section">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Delivery</p>
            <h2>Delivery channels</h2>
          </div>
        </div>
        <p class="hint">Bring your own Telegram bot or WhatsApp account. Credentials are encrypted before they are stored and are never shown again.</p>

        <ol class="steps">
          <li>Open <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer">@BotFather</a>, send <code>/newbot</code> and copy the bot token.</li>
          <li>Open your new bot in Telegram and send it <code>/start</code>.</li>
          <li>Paste the token below and click “Find my chat”, or enter your chat ID manually.</li>
        </ol>

        <form class="channel-grid" id="telegram-form" autocomplete="off" style="margin-top:1.1rem">
          <label class="field wide">
            <span>Bot token</span>
            <input name="botToken" id="bot-token" type="password" placeholder="123456789:ABC…" required />
          </label>
          <div class="wide discover-row">
            <button class="btn btn-secondary btn-sm" type="button" id="discover-button">Find my chat</button>
            <select id="chat-select" hidden aria-label="Discovered chats"></select>
          </div>
          <label class="field">
            <span>Chat ID</span>
            <input name="recipient" id="chat-id" placeholder="123456789" required />
          </label>
          <label class="field">
            <span>Label <span class="field-hint">optional</span></span>
            <input name="label" id="channel-label" maxlength="60" placeholder="My Telegram" />
          </label>
          <div class="actions-row">
            <button class="btn btn-primary" type="submit" id="connect-button">Connect Telegram</button>
          </div>
        </form>

        <div class="card empty-state" id="channel-empty" hidden>
          <strong>No channels connected yet</strong>
          <span>Connect Telegram or WhatsApp to start receiving reminders.</span>
        </div>
        <ul class="data-list" id="channel-list"></ul>
        <div id="channel-status" class="channel-status"></div>

        <details class="channel-setup">
          <summary>Connect WhatsApp with Twilio (BYOK)</summary>
          <div class="channel-setup-body">
            <p class="hint">Use your own Twilio account. For the WhatsApp sandbox, first send the join code from your phone to the Twilio sandbox number.</p>
            <form class="channel-grid" id="twilio-form" autocomplete="off">
              <label class="field">
                <span>Account SID</span>
                <input id="twilio-sid" placeholder="AC…" required />
              </label>
              <label class="field">
                <span>Auth token</span>
                <input id="twilio-token" type="password" placeholder="Your auth token" required />
              </label>
              <label class="field">
                <span>Sender (From)</span>
                <input id="twilio-from" placeholder="+14155238886" required />
              </label>
              <label class="field">
                <span>Your WhatsApp number (To)</span>
                <input id="twilio-to" placeholder="+919876543210" required />
              </label>
              <label class="field">
                <span>Content SID <span class="field-hint">optional template</span></span>
                <input id="twilio-content-sid" placeholder="HX…" />
              </label>
              <label class="field">
                <span>Label <span class="field-hint">optional</span></span>
                <input id="twilio-label" maxlength="60" placeholder="My WhatsApp" />
              </label>
              <div class="actions-row">
                <button class="btn btn-primary" type="submit">Connect WhatsApp</button>
              </div>
            </form>
            <div id="twilio-status" class="channel-status"></div>
          </div>
        </details>

        <details class="channel-setup">
          <summary>Connect WhatsApp with Meta Cloud API (BYOK)</summary>
          <div class="channel-setup-body">
            <p class="hint">Create a Meta app with the WhatsApp product, generate a system-user access token and note the phone number ID. Business-initiated reminders need an approved template with a <code>{{1}}</code> body variable for the person's name.</p>
            <form class="channel-grid" id="meta-form" autocomplete="off">
              <label class="field">
                <span>Access token</span>
                <input id="meta-token" type="password" placeholder="EAAG…" required />
              </label>
              <label class="field">
                <span>Phone number ID</span>
                <input id="meta-phone-id" placeholder="123456789012345" required />
              </label>
              <label class="field">
                <span>Your WhatsApp number (To)</span>
                <input id="meta-to" placeholder="+919876543210" required />
              </label>
              <label class="field">
                <span>Template name</span>
                <input id="meta-template" placeholder="birthday_reminder" />
              </label>
              <label class="field">
                <span>Template language</span>
                <input id="meta-language" placeholder="en_US" value="en_US" />
              </label>
              <label class="field">
                <span>Label <span class="field-hint">optional</span></span>
                <input id="meta-label" maxlength="60" placeholder="My WhatsApp" />
              </label>
              <div class="actions-row">
                <button class="btn btn-primary" type="submit">Connect with Meta</button>
              </div>
            </form>
            <div id="meta-status" class="channel-status"></div>
          </div>
        </details>
      </section>

      <section id="schedule" class="card panel section">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Timing</p>
            <h2>Delivery schedule</h2>
          </div>
        </div>
        <p class="hint">Reminders are sent once a day when the clock in your timezone reaches the selected hour.</p>
        <form class="settings-grid" id="settings-form" autocomplete="off">
          <label class="field">
            <span>Timezone</span>
            <select id="timezone" name="timezone" required>
              <option value="UTC">UTC</option>
            </select>
          </label>
          <label class="field">
            <span>Send at</span>
            <select id="send-hour" name="sendHour" required>
              <option value="0">00:00</option><option value="1">01:00</option>
              <option value="2">02:00</option><option value="3">03:00</option>
              <option value="4">04:00</option><option value="5">05:00</option>
              <option value="6">06:00</option><option value="7">07:00</option>
              <option value="8">08:00</option><option value="9">09:00</option>
              <option value="10">10:00</option><option value="11">11:00</option>
              <option value="12">12:00</option><option value="13">13:00</option>
              <option value="14">14:00</option><option value="15">15:00</option>
              <option value="16">16:00</option><option value="17">17:00</option>
              <option value="18">18:00</option><option value="19">19:00</option>
              <option value="20">20:00</option><option value="21">21:00</option>
              <option value="22">22:00</option><option value="23">23:00</option>
            </select>
          </label>
          <div class="actions-row">
            <button class="btn btn-primary" type="submit">Save schedule</button>
          </div>
        </form>
        <p class="field-hint settings-hint" id="timezone-hint"></p>
        <div id="settings-status" class="channel-status"></div>
      </section>

      <section id="account" class="card panel section">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Privacy</p>
            <h2>Your data</h2>
          </div>
        </div>
        <p class="hint">Download a JSON copy of your reminders, connected channels and recent delivery history. Deleting your account removes all of this data immediately and cannot be undone.</p>
        <div class="account-actions">
          <a class="btn btn-secondary export-link" href="/api/account/export">Export my data</a>
          <button class="btn btn-danger" type="button" id="delete-account">Delete account</button>
        </div>
        <p class="hint" style="margin-top:14px"><a href="/privacy-policy">Read the privacy policy</a></p>
      </section>

      <footer class="app-footer">
        <span>&copy; 2026 BirthdayBuzz</span>
        <div>
          <a href="/privacy-policy">Privacy policy</a>
          <a href="https://github.com/infinit10/birthday-buzz" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </footer>
    </main>
  </div>

  <dialog class="dialog" id="delete-account-dialog" aria-labelledby="delete-account-title" aria-describedby="delete-account-description">
    <form class="dialog-card" id="delete-account-form">
      <div class="dialog-head">
        <span class="dialog-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.2M12 16.8h.01"/></svg>
        </span>
        <div>
          <p class="eyebrow">Danger zone</p>
          <h2 id="delete-account-title">Delete your account?</h2>
        </div>
      </div>
      <p class="dialog-body" id="delete-account-description">This permanently removes your reminders, connected channels and recent delivery history. There is no undo.</p>
      <label class="field">
        <span>Type DELETE to confirm</span>
        <input id="delete-confirm-input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="DELETE" />
      </label>
      <div id="delete-account-status" class="channel-status" role="alert"></div>
      <div class="dialog-actions">
        <button class="btn btn-secondary" type="button" id="delete-account-cancel">Cancel</button>
        <button class="btn btn-danger-solid" type="submit" id="delete-account-confirm" disabled>Delete account</button>
      </div>
    </form>
  </dialog>

  <dialog class="dialog" id="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-description">
    <form class="dialog-card" id="confirm-form">
      <div class="dialog-head">
        <span class="dialog-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.2M12 16.8h.01"/></svg>
        </span>
        <div>
          <p class="eyebrow">Confirm</p>
          <h2 id="confirm-title">Delete this reminder?</h2>
        </div>
      </div>
      <p class="dialog-body" id="confirm-description"></p>
      <div class="dialog-actions">
        <button class="btn btn-secondary" type="button" id="confirm-cancel">Cancel</button>
        <button class="btn btn-danger-solid" type="submit" id="confirm-submit">Delete</button>
      </div>
    </form>
  </dialog>

  <div id="toast" role="status" aria-live="polite"></div>

  <script>
    const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const MONTHS_SHORT = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const state = { reminders: [], editingId: null };

    const listEl = document.getElementById('reminder-list');
    const emptyEl = document.getElementById('empty-state');
    const countEl = document.getElementById('reminder-count');
    const formEl = document.getElementById('reminder-form');
    const submitEl = document.getElementById('submit-button');
    const cancelEl = document.getElementById('cancel-button');
    const toastEl = document.getElementById('toast');
    const fields = {
      name: document.getElementById('field-name'),
      month: document.getElementById('field-month'),
      day: document.getElementById('field-day'),
      year: document.getElementById('field-year'),
      notes: document.getElementById('field-notes'),
    };

    function toast(message, isError = false) {
      toastEl.textContent = message;
      toastEl.classList.toggle('error', isError);
      toastEl.classList.add('show');
      clearTimeout(toast.timer);
      toast.timer = setTimeout(() => toastEl.classList.remove('show'), 2600);
    }

    async function api(path, options = {}) {
      const response = await fetch(path, {
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        ...options,
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = '/';
        throw new Error('Not signed in');
      }
      if (!response.ok) throw new Error(data.error || 'Request failed');
      return data;
    }

    const confirmDialogEl = document.getElementById('confirm-dialog');
    const confirmFormEl = document.getElementById('confirm-form');
    const confirmTitleEl = document.getElementById('confirm-title');
    const confirmDescriptionEl = document.getElementById('confirm-description');
    const confirmSubmitEl = document.getElementById('confirm-submit');
    const confirmCancelEl = document.getElementById('confirm-cancel');
    let confirmResolver = null;

    function finishConfirmation(result) {
      const resolve = confirmResolver;
      confirmResolver = null;
      if (confirmDialogEl.open) confirmDialogEl.close();
      if (resolve) resolve(result);
    }

    function askForConfirmation({ title, description, confirmLabel = 'Delete' }) {
      if (confirmDialogEl.open) return Promise.resolve(false);
      confirmTitleEl.textContent = title;
      confirmDescriptionEl.textContent = description;
      confirmSubmitEl.textContent = confirmLabel;
      return new Promise((resolve) => {
        confirmResolver = resolve;
        confirmDialogEl.showModal();
        confirmCancelEl.focus();
      });
    }

    confirmFormEl.addEventListener('submit', (event) => {
      event.preventDefault();
      finishConfirmation(true);
    });

    confirmCancelEl.addEventListener('click', () => finishConfirmation(false));

    confirmDialogEl.addEventListener('cancel', (event) => {
      event.preventDefault();
      finishConfirmation(false);
    });

    confirmDialogEl.addEventListener('click', (event) => {
      if (event.target === confirmDialogEl) finishConfirmation(false);
    });

    confirmDialogEl.addEventListener('close', () => {
      if (confirmResolver) finishConfirmation(false);
    });

    function dateLabel(reminder) {
      const base = MONTHS[reminder.month] + ' ' + reminder.day;
      return reminder.year ? base + ', ' + reminder.year : base;
    }

    function render() {
      listEl.replaceChildren();
      emptyEl.hidden = state.reminders.length > 0;
      countEl.textContent = String(state.reminders.length);

      for (const reminder of state.reminders) {
        const item = document.createElement('li');

        const chip = document.createElement('span');
        chip.className = 'date-chip';
        const chipMonth = document.createElement('span');
        chipMonth.className = 'm';
        chipMonth.textContent = MONTHS_SHORT[reminder.month];
        const chipDay = document.createElement('span');
        chipDay.className = 'd';
        chipDay.textContent = String(reminder.day);
        chip.append(chipMonth, chipDay);

        const main = document.createElement('div');
        main.className = 'data-main';

        const name = document.createElement('div');
        name.className = 'data-name';
        name.textContent = reminder.name;

        const date = document.createElement('div');
        date.className = 'data-meta';
        date.textContent = dateLabel(reminder);

        main.append(name, date);

        if (reminder.notes) {
          const notes = document.createElement('div');
          notes.className = 'data-notes';
          notes.textContent = reminder.notes;
          main.append(notes);
        }

        const actions = document.createElement('div');
        actions.className = 'row-actions';

        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'edit';
        edit.textContent = 'Edit';
        edit.addEventListener('click', () => startEdit(reminder));

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'delete';
        remove.textContent = 'Delete';
        remove.addEventListener('click', () => removeReminder(reminder));

        actions.append(edit, remove);
        item.append(chip, main, actions);
        listEl.append(item);
      }
    }

    function resetForm() {
      state.editingId = null;
      formEl.reset();
      fields.month.value = '1';
      submitEl.textContent = 'Add reminder';
      cancelEl.hidden = true;
    }

    function startEdit(reminder) {
      state.editingId = reminder.id;
      fields.name.value = reminder.name;
      fields.month.value = String(reminder.month);
      fields.day.value = String(reminder.day);
      fields.year.value = reminder.year ? String(reminder.year) : '';
      fields.notes.value = reminder.notes || '';
      submitEl.textContent = 'Save changes';
      cancelEl.hidden = false;
      formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      fields.name.focus();
    }

    function payload() {
      return {
        name: fields.name.value,
        month: Number(fields.month.value),
        day: Number(fields.day.value),
        year: fields.year.value === '' ? null : Number(fields.year.value),
        notes: fields.notes.value,
      };
    }

    formEl.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        if (state.editingId) {
          await api('/api/reminders/' + encodeURIComponent(state.editingId), {
            method: 'PUT',
            body: JSON.stringify(payload()),
          });
          toast('Reminder updated');
        } else {
          await api('/api/reminders', {
            method: 'POST',
            body: JSON.stringify(payload()),
          });
          toast('Reminder added');
        }
        resetForm();
        await loadReminders();
      } catch (error) {
        toast(error.message, true);
      }
    });

    cancelEl.addEventListener('click', resetForm);

    async function removeReminder(reminder) {
      const confirmed = await askForConfirmation({
        title: 'Delete reminder?',
        description: 'Remove the birthday reminder for ' + reminder.name + '? This cannot be undone.',
        confirmLabel: 'Delete reminder',
      });
      if (!confirmed) return;
      try {
        await api('/api/reminders/' + encodeURIComponent(reminder.id), { method: 'DELETE' });
        toast('Reminder deleted');
        if (state.editingId === reminder.id) resetForm();
        await loadReminders();
      } catch (error) {
        toast(error.message, true);
      }
    }

    async function loadReminders() {
      const data = await api('/api/reminders');
      state.reminders = data.reminders;
      render();
    }

    const channelState = { channels: [] };
    const telegramForm = document.getElementById('telegram-form');
    const botTokenEl = document.getElementById('bot-token');
    const chatSelectEl = document.getElementById('chat-select');
    const chatIdEl = document.getElementById('chat-id');
    const channelLabelEl = document.getElementById('channel-label');
    const discoverButton = document.getElementById('discover-button');
    const channelListEl = document.getElementById('channel-list');
    const channelEmptyEl = document.getElementById('channel-empty');
    const channelStatusEl = document.getElementById('channel-status');

    function setChannelStatus(message, kind = '') {
      channelStatusEl.textContent = message || '';
      channelStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
    }

    function channelTypeLabel(type) {
      if (type === 'telegram') return 'Telegram';
      if (type === 'whatsapp_twilio') return 'WhatsApp (Twilio)';
      if (type === 'whatsapp_meta') return 'WhatsApp (Meta)';
      return type;
    }

    function channelIcon(type) {
      const span = document.createElement('span');
      span.className = 'channel-icon';
      span.innerHTML = type === 'telegram'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-9.4 9.4"/><path d="M21 3 14 21l-2.4-8.6L3 10 21 3Z"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5.5L3 22v-6.5a8 8 0 0 1 8-8h2a7 7 0 0 1 7 4Z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/></svg>';
      return span;
    }

    function renderChannels() {
      channelListEl.replaceChildren();
      channelEmptyEl.hidden = channelState.channels.length > 0;

      for (const channel of channelState.channels) {
        const item = document.createElement('li');
        item.append(channelIcon(channel.type));

        const main = document.createElement('div');
        main.className = 'data-main';

        const title = document.createElement('div');
        title.className = 'data-name';
        title.textContent = channel.label;

        const badge = document.createElement('span');
        badge.className = 'badge ' + channel.status;
        badge.textContent = channel.status;
        title.append(badge);

        const meta = document.createElement('div');
        meta.className = 'data-meta';
        meta.textContent = channelTypeLabel(channel.type) + ' · ' + channel.recipient;

        main.append(title, meta);

        if (channel.lastError) {
          const error = document.createElement('div');
          error.className = 'data-notes';
          error.style.color = 'var(--danger)';
          error.textContent = channel.lastError;
          main.append(error);
        }

        const actions = document.createElement('div');
        actions.className = 'row-actions';

        const test = document.createElement('button');
        test.type = 'button';
        test.className = 'edit';
        test.textContent = 'Send test';
        test.addEventListener('click', () => testChannel(channel, test));

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'delete';
        remove.textContent = 'Remove';
        remove.addEventListener('click', () => removeChannel(channel));

        actions.append(test, remove);
        item.append(main, actions);
        channelListEl.append(item);
      }
    }

    async function loadChannels() {
      const data = await api('/api/channels');
      channelState.channels = data.channels;
      renderChannels();
    }

    async function testChannel(channel, button) {
      button.disabled = true;
      setChannelStatus('Sending a test message to ' + channel.label + '…');
      try {
        const result = await api('/api/channels/' + encodeURIComponent(channel.id) + '/test', {
          method: 'POST',
          body: '{}',
        });
        if (result.ok) {
          setChannelStatus('Test message sent. Check ' + channel.label + '.', 'success');
          toast('Test message sent');
        } else {
          setChannelStatus(result.error || 'Test message failed', 'error');
        }
        await loadChannels();
      } catch (error) {
        setChannelStatus(error.message, 'error');
      } finally {
        button.disabled = false;
      }
    }

    async function removeChannel(channel) {
      const confirmed = await askForConfirmation({
        title: 'Remove channel?',
        description: 'Disconnect ' + channel.label + '? Reminders will stop sending through it.',
        confirmLabel: 'Remove channel',
      });
      if (!confirmed) return;
      try {
        await api('/api/channels/' + encodeURIComponent(channel.id), { method: 'DELETE' });
        toast('Channel removed');
        await loadChannels();
      } catch (error) {
        setChannelStatus(error.message, 'error');
      }
    }

    discoverButton.addEventListener('click', async () => {
      const botToken = botTokenEl.value.trim();
      if (!botToken) {
        setChannelStatus('Paste your bot token first.', 'error');
        return;
      }

      discoverButton.disabled = true;
      setChannelStatus('Looking for recent messages to your bot…');
      try {
        const data = await api('/api/channels/telegram/discover', {
          method: 'POST',
          body: JSON.stringify({ botToken }),
        });

        chatSelectEl.replaceChildren();
        if (!data.chats.length) {
          chatSelectEl.hidden = true;
          setChannelStatus(
            'No chats found. Open your bot in Telegram, send /start, then try again — or paste your chat ID manually.',
            'error',
          );
          return;
        }

        for (const chat of data.chats) {
          const option = document.createElement('option');
          option.value = chat.chatId;
          option.textContent = chat.name + ' (' + chat.chatId + ')';
          chatSelectEl.append(option);
        }
        chatSelectEl.hidden = false;
        chatIdEl.value = data.chats[0].chatId;
        setChannelStatus('Found ' + data.chats.length + ' chat(s). Pick one and connect.', 'success');
      } catch (error) {
        setChannelStatus(error.message, 'error');
      } finally {
        discoverButton.disabled = false;
      }
    });

    chatSelectEl.addEventListener('change', () => {
      chatIdEl.value = chatSelectEl.value;
    });

    telegramForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await api('/api/channels', {
          method: 'POST',
          body: JSON.stringify({
            type: 'telegram',
            label: channelLabelEl.value,
            credentials: { botToken: botTokenEl.value.trim() },
            recipient: chatIdEl.value.trim(),
          }),
        });
        telegramForm.reset();
        chatSelectEl.hidden = true;
        setChannelStatus('');
        toast('Telegram connected');
        await loadChannels();
      } catch (error) {
        setChannelStatus(error.message, 'error');
      }
    });

    const twilioForm = document.getElementById('twilio-form');
    const twilioStatusEl = document.getElementById('twilio-status');

    function setTwilioStatus(message, kind = '') {
      twilioStatusEl.textContent = message || '';
      twilioStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
    }

    twilioForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const contentSid = document.getElementById('twilio-content-sid').value.trim();
      try {
        await api('/api/channels', {
          method: 'POST',
          body: JSON.stringify({
            type: 'whatsapp_twilio',
            label: document.getElementById('twilio-label').value,
            credentials: {
              accountSid: document.getElementById('twilio-sid').value.trim(),
              authToken: document.getElementById('twilio-token').value.trim(),
              from: document.getElementById('twilio-from').value.trim(),
            },
            recipient: document.getElementById('twilio-to').value.trim(),
            config: contentSid ? { contentSid } : {},
          }),
        });
        twilioForm.reset();
        setTwilioStatus('');
        toast('WhatsApp connected');
        await loadChannels();
      } catch (error) {
        setTwilioStatus(error.message, 'error');
      }
    });

    const metaForm = document.getElementById('meta-form');
    const metaStatusEl = document.getElementById('meta-status');

    function setMetaStatus(message, kind = '') {
      metaStatusEl.textContent = message || '';
      metaStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
    }

    metaForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await api('/api/channels', {
          method: 'POST',
          body: JSON.stringify({
            type: 'whatsapp_meta',
            label: document.getElementById('meta-label').value,
            credentials: {
              accessToken: document.getElementById('meta-token').value.trim(),
              phoneNumberId: document.getElementById('meta-phone-id').value.trim(),
            },
            recipient: document.getElementById('meta-to').value.trim(),
            config: {
              templateName: document.getElementById('meta-template').value.trim(),
              languageCode: document.getElementById('meta-language').value.trim(),
            },
          }),
        });
        metaForm.reset();
        setMetaStatus('');
        toast('WhatsApp connected');
        await loadChannels();
      } catch (error) {
        setMetaStatus(error.message, 'error');
      }
    });

    const settingsForm = document.getElementById('settings-form');
    const timezoneEl = document.getElementById('timezone');
    const sendHourEl = document.getElementById('send-hour');
    const timezoneHintEl = document.getElementById('timezone-hint');
    const settingsStatusEl = document.getElementById('settings-status');

    function setSettingsStatus(message, kind = '') {
      settingsStatusEl.textContent = message || '';
      settingsStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
    }

    const FALLBACK_TIMEZONES = [
      'UTC', 'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi',
      'America/Anchorage', 'America/Bogota', 'America/Chicago', 'America/Denver',
      'America/Halifax', 'America/Lima', 'America/Los_Angeles', 'America/Mexico_City',
      'America/New_York', 'America/Phoenix', 'America/Santiago', 'America/Sao_Paulo',
      'America/Toronto', 'America/Vancouver', 'Asia/Bangkok', 'Asia/Colombo', 'Asia/Dhaka',
      'Asia/Dubai', 'Asia/Hong_Kong', 'Asia/Jakarta', 'Asia/Jerusalem', 'Asia/Karachi',
      'Asia/Kathmandu', 'Asia/Kolkata', 'Asia/Manila', 'Asia/Riyadh', 'Asia/Seoul',
      'Asia/Shanghai', 'Asia/Singapore', 'Asia/Taipei', 'Asia/Tehran', 'Asia/Tokyo',
      'Australia/Adelaide', 'Australia/Brisbane', 'Australia/Melbourne', 'Australia/Perth',
      'Australia/Sydney', 'Europe/Amsterdam', 'Europe/Athens', 'Europe/Berlin',
      'Europe/Brussels', 'Europe/Dublin', 'Europe/Helsinki', 'Europe/Istanbul',
      'Europe/Lisbon', 'Europe/London', 'Europe/Madrid', 'Europe/Moscow', 'Europe/Paris',
      'Europe/Prague', 'Europe/Rome', 'Europe/Stockholm', 'Europe/Vienna', 'Europe/Warsaw',
      'Europe/Zurich', 'Pacific/Auckland', 'Pacific/Fiji', 'Pacific/Honolulu',
    ];

    function detectTimezone() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch (_) {
        return '';
      }
    }

    function timezoneOptions() {
      try {
        const supported = Intl.supportedValuesOf('timeZone');
        if (supported && supported.length) return supported;
      } catch (_) {}
      return FALLBACK_TIMEZONES;
    }

    function populateTimezones(selected) {
      const detected = detectTimezone();
      const zones = new Set(['UTC']);
      for (const zone of timezoneOptions()) zones.add(zone);
      if (detected) zones.add(detected);
      if (selected) zones.add(selected);

      const fragment = document.createDocumentFragment();
      for (const zone of Array.from(zones).sort((a, b) => a.localeCompare(b))) {
        const option = document.createElement('option');
        option.value = zone;
        option.textContent = zone.replace(/_/g, ' ');
        fragment.append(option);
      }
      timezoneEl.replaceChildren(fragment);
      timezoneEl.value = selected || detected || 'UTC';
    }

    function applySettings(user) {
      const selected = user.timezone || 'UTC';
      populateTimezones(selected);
      sendHourEl.value = String(user.sendHour ?? 8);

      const detected = detectTimezone();
      timezoneHintEl.textContent =
        detected && detected !== selected ? 'Detected in this browser: ' + detected : '';
    }

    settingsForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const data = await api('/api/settings', {
          method: 'PUT',
          body: JSON.stringify({
            timezone: timezoneEl.value.trim(),
            sendHour: Number(sendHourEl.value),
          }),
        });
        applySettings({ timezone: data.settings.timezone, sendHour: data.settings.sendHour });
        setSettingsStatus('Schedule saved.', 'success');
        toast('Schedule saved');
      } catch (error) {
        setSettingsStatus(error.message, 'error');
      }
    });

    const deleteAccountButton = document.getElementById('delete-account');
    const deleteDialog = document.getElementById('delete-account-dialog');
    const deleteForm = document.getElementById('delete-account-form');
    const deleteInput = document.getElementById('delete-confirm-input');
    const deleteCancelButton = document.getElementById('delete-account-cancel');
    const deleteConfirmButton = document.getElementById('delete-account-confirm');
    const deleteStatusEl = document.getElementById('delete-account-status');

    function setDeleteStatus(message, kind = '') {
      deleteStatusEl.textContent = message || '';
      deleteStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
    }

    function resetDeleteDialog() {
      deleteInput.value = '';
      deleteConfirmButton.disabled = true;
      deleteConfirmButton.textContent = 'Delete account';
      deleteAccountButton.disabled = false;
      setDeleteStatus('');
    }

    function isDeleteConfirmation() {
      return deleteInput.value.trim().toUpperCase() === 'DELETE';
    }

    deleteAccountButton.addEventListener('click', () => {
      resetDeleteDialog();
      deleteDialog.showModal();
      deleteInput.focus();
    });

    deleteInput.addEventListener('input', () => {
      deleteConfirmButton.disabled = !isDeleteConfirmation();
      setDeleteStatus('');
    });

    deleteCancelButton.addEventListener('click', () => deleteDialog.close());

    deleteDialog.addEventListener('click', (event) => {
      if (event.target === deleteDialog) deleteDialog.close();
    });

    deleteDialog.addEventListener('close', resetDeleteDialog);

    deleteForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!isDeleteConfirmation()) return;

      deleteConfirmButton.disabled = true;
      deleteConfirmButton.textContent = 'Deleting…';
      setDeleteStatus('Deleting your account…');
      try {
        await api('/api/account', { method: 'DELETE' });
        window.location.href = '/';
      } catch (error) {
        setDeleteStatus(error.message, 'error');
        deleteConfirmButton.disabled = false;
        deleteConfirmButton.textContent = 'Delete account';
      }
    });

    const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
    const navSections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    const header = document.querySelector('.app-header');
    const sidebar = document.querySelector('.sidebar');

    function updateActiveSection() {
      if (!navSections.length) return;

      const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
      const sidebarBottom =
        window.innerWidth <= 900 && sidebar ? sidebar.getBoundingClientRect().bottom : 0;
      const scrollMargin =
        parseFloat(window.getComputedStyle(navSections[0]).scrollMarginTop) || 0;
      const activationLine = Math.max(headerBottom, sidebarBottom, scrollMargin) + 2;
      let activeSection = navSections[0];

      for (const section of navSections) {
        if (section.getBoundingClientRect().top > activationLine) break;
        activeSection = section;
      }

      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        activeSection = navSections[navSections.length - 1];
      }

      const hashSection = navSections.find(
        (section) =>
          window.location.hash === '#' + section.id &&
          section.getBoundingClientRect().top <= activationLine &&
          section.getBoundingClientRect().bottom > activationLine,
      );
      if (hashSection) activeSection = hashSection;

      for (const link of navLinks) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + activeSection.id);
      }
    }

    let activeSectionUpdateScheduled = false;
    function scheduleActiveSectionUpdate() {
      if (activeSectionUpdateScheduled) return;
      activeSectionUpdateScheduled = true;
      window.requestAnimationFrame(() => {
        activeSectionUpdateScheduled = false;
        updateActiveSection();
      });
    }

    window.addEventListener('scroll', scheduleActiveSectionUpdate, { passive: true });
    window.addEventListener('resize', scheduleActiveSectionUpdate);
    window.addEventListener('hashchange', scheduleActiveSectionUpdate);
    updateActiveSection();

    async function init() {
      try {
        const me = await api('/api/me');
        document.getElementById('user-label').textContent =
          me.user.name ? me.user.name + ' (' + me.user.email + ')' : me.user.email;
        applySettings(me.user);
        await Promise.all([loadReminders(), loadChannels()]);
      } catch (error) {
        toast(error.message, true);
      }
    }

    init();
  </script>
  ${themeToggleScript}
</body>
</html>`;
