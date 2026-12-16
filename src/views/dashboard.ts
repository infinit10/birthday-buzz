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
.status-card { display: grid; gap: 0.6rem; }
.status-head { display: flex; align-items: center; gap: 0.45rem; }
.status-head strong { margin: 0; font-size: 0.88rem; }
.status-dot {
  width: 9px;
  height: 9px;
  flex: none;
  border-radius: 50%;
  background: var(--border-strong);
}
.status-dot.active { background: var(--success); box-shadow: 0 0 0 3px var(--success-soft); }
.status-dot.inactive { background: var(--warning); box-shadow: 0 0 0 3px var(--warning-soft); }
.status-meta { display: grid; gap: 0.45rem; margin: 0; }
.status-meta div { display: grid; gap: 0.05rem; }
.status-meta dt {
  margin: 0;
  color: var(--muted);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}
.status-meta dd {
  margin: 0;
  color: var(--text-soft);
  font-size: 0.8rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.status-hint { margin: 0; color: var(--muted); font-size: 0.75rem; }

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
.panel-title-row {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}
.title-inline {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.panel-tools { display: flex; align-items: center; gap: 0.55rem; flex: none; }
.panel-tools .btn svg { width: 16px; height: 16px; }

.reminder-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) 92px;
  gap: 0.75rem;
  align-items: end;
}
.reminder-grid .wide { grid-column: 1 / -1; }

.schedule-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 1.1rem 0 0;
  padding: 0.9rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface-muted);
}
.schedule-summary div { display: grid; gap: 0.15rem; min-width: 0; }
.schedule-summary .wide { grid-column: 1 / -1; }
.schedule-summary dt {
  color: var(--muted);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}
.schedule-summary dd {
  margin: 0;
  color: var(--text-soft);
  font-size: 0.88rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.schedule-summary dd.is-custom { font-weight: 500; white-space: pre-wrap; }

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
  grid-template-columns: minmax(0, 1.6fr) 140px;
  gap: 0.75rem;
  align-items: end;
  margin-top: 1.1rem;
}
.settings-hint { margin-top: 0.55rem; }
.schedule-actions { align-items: center; justify-content: space-between; }
.schedule-actions-primary { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-left: auto; }
.actions-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.discover-row { display: flex; gap: 0.55rem; align-items: center; flex-wrap: wrap; }
.discover-row select { max-width: 320px; }

.app-loader {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  transition: opacity 0.2s ease, visibility 0.2s ease;
}
.app-loader.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
.app-loader-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
  color: var(--muted);
  font-size: 0.9rem;
}
.app-loader-spinner {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 3px solid var(--border);
  border-top-color: var(--accent);
  animation: app-spin 0.8s linear infinite;
}
@keyframes app-spin {
  to { transform: rotate(360deg); }
}
.app-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 210;
  overflow: hidden;
}
.app-progress span {
  display: block;
  width: 40%;
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  animation: app-progress 1.1s ease-in-out infinite;
}
@keyframes app-progress {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(350%); }
}
@media (prefers-reduced-motion: reduce) {
  .app-loader-spinner { animation-duration: 2.4s; }
  .app-progress span { animation-duration: 2.4s; }
}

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
  <noscript><style>#app-loader { display: none !important; }</style></noscript>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <div class="app-loader" id="app-loader" role="status" aria-live="polite">
    <div class="app-loader-card">
      <span class="app-loader-spinner" aria-hidden="true"></span>
      <p>Loading your dashboard…</p>
    </div>
  </div>
  <div class="app-progress" id="app-progress" hidden aria-hidden="true"><span></span></div>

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
      <div class="sidebar-card status-card" id="status-card" aria-live="polite">
        <div class="status-head">
          <span class="status-dot" id="status-dot" aria-hidden="true"></span>
          <strong id="status-label">Checking status…</strong>
        </div>
        <dl class="status-meta">
          <div>
            <dt>Next send</dt>
            <dd id="status-next">—</dd>
          </div>
          <div>
            <dt>Last sent</dt>
            <dd id="status-last">Not yet</dd>
          </div>
        </dl>
        <p class="status-hint" id="status-hint" hidden></p>
      </div>
    </nav>

    <main class="content">
      <section id="reminders" class="card panel section">
        <div class="panel-head">
          <div class="panel-title-row">
            <p class="eyebrow">People</p>
            <div class="title-inline">
              <h2>Birthday reminders</h2>
              <span class="count" id="reminder-count">0</span>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" type="button" id="add-reminder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            Add reminder
          </button>
        </div>

        <ul class="data-list" id="reminder-list"></ul>
        <div class="card empty-state" id="empty-state" hidden>
          <strong>No reminders yet</strong>
          <span>Add your first birthday and it will show up here.</span>
          <button class="btn btn-secondary btn-sm" type="button" id="empty-add-reminder">Add your first reminder</button>
        </div>

  <dialog class="dialog" id="reminder-dialog" aria-labelledby="reminder-dialog-title">
    <form class="dialog-card" id="reminder-form" autocomplete="off">
      <div class="dialog-head">
        <span class="dialog-icon accent" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>
        </span>
        <div>
          <p class="eyebrow">Birthday</p>
          <h2 id="reminder-dialog-title">Add reminder</h2>
        </div>
      </div>
      <div class="reminder-grid">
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
      </div>
      <div id="reminder-status" class="channel-status" role="alert"></div>
      <div class="dialog-actions">
        <button class="btn btn-secondary" type="button" id="cancel-button">Cancel</button>
        <button class="btn btn-primary" type="submit" id="submit-button">Add reminder</button>
      </div>
    </form>
  </dialog>
      </section>

      <section id="channels" class="card panel section">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Delivery</p>
            <h2>Delivery channels</h2>
          </div>
        </div>
        <p class="hint">Bring your own Telegram bot or WhatsApp account. Credentials are encrypted before they are stored and are never shown again.</p>

        <div class="card empty-state" id="channel-empty" hidden>
          <strong>No channels connected yet</strong>
          <span>Connect Telegram or WhatsApp to start receiving reminders.</span>
        </div>
        <ul class="data-list" id="channel-list"></ul>
        <div id="channel-status" class="channel-status"></div>

        <details class="channel-setup" id="telegram-setup">
          <summary>Connect Telegram (BYOK)</summary>
          <div class="channel-setup-body">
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
            <div id="telegram-status" class="channel-status"></div>
          </div>
        </details>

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
          <button class="btn btn-secondary btn-sm" type="button" id="edit-schedule">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4.5L19 9.5a2.1 2.1 0 0 0-3-3L5.5 17 4 20Z"/><path d="m14.5 8 3 3"/></svg>
            Edit schedule
          </button>
        </div>
        <p class="hint">Reminders are sent once a day when the clock in your timezone reaches the selected hour.</p>

        <dl class="schedule-summary" id="schedule-summary">
          <div>
            <dt>Timezone</dt>
            <dd id="summary-timezone">UTC</dd>
          </div>
          <div>
            <dt>Send at</dt>
            <dd id="summary-hour">08:00</dd>
          </div>
          <div class="wide">
            <dt>Message</dt>
            <dd id="summary-template">Default message</dd>
          </div>
        </dl>

        <form class="settings-grid" id="settings-form" autocomplete="off" hidden>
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
          <label class="field wide">
            <span>Message template <span class="field-hint">optional</span></span>
            <textarea id="reminder-template" name="template" rows="4" maxlength="1000"></textarea>
          </label>
          <p class="field-hint template-hint wide">
            Placeholders: <code>{name}</code>, <code>{month}</code>, <code>{day}</code>,
            <code>{year}</code>. Leave blank to use the default message.
          </p>
          <div class="actions-row schedule-actions wide">
            <button class="btn btn-ghost btn-sm" type="button" id="template-reset">Reset to default</button>
            <div class="schedule-actions-primary">
              <button class="btn btn-primary" type="submit">Save schedule</button>
              <button class="btn btn-ghost" type="button" id="schedule-cancel">Cancel</button>
            </div>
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

  <script src="/dashboard.js" defer></script>
  ${themeToggleScript}
</body>
</html>`;
