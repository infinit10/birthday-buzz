import { baseStyles, themeHead, themeToggleButton, themeToggleScript } from './theme';

const homeStyles = `
.home-hero {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: clamp(3rem, 7vw, 5.5rem) clamp(1rem, 4vw, 2rem) clamp(2rem, 5vw, 4rem);
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: center;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.36rem 0.72rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}
.pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 0 4px var(--success-soft);
}
.home-hero h1 {
  margin-top: 1.1rem;
  font-size: clamp(2.4rem, 5.4vw, 4rem);
  letter-spacing: -0.045em;
}
.home-hero h1 em { font-style: normal; color: var(--accent); }
.hero-sub {
  margin-top: 1.1rem;
  max-width: 34rem;
  color: var(--text-soft);
  font-size: clamp(1rem, 1.6vw, 1.1rem);
}
.hero-actions { display: flex; flex-wrap: wrap; gap: 0.7rem; margin-top: 1.7rem; }
.hero-note { margin-top: 1rem; color: var(--muted); font-size: 0.84rem; }
.google-g { width: 17px; height: 17px; }

.hero-visual { position: relative; min-height: 360px; display: grid; place-items: center; }
.glow {
  position: absolute;
  inset: 8% 12%;
  z-index: 0;
  background:
    radial-gradient(circle at 30% 30%, rgba(139, 135, 255, 0.5), transparent 55%),
    radial-gradient(circle at 70% 70%, rgba(141, 92, 246, 0.35), transparent 55%);
  filter: blur(38px);
}
.preview-card {
  position: relative;
  z-index: 2;
  width: min(100%, 360px);
  padding: 1.25rem;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: 0 30px 70px -30px rgba(29, 25, 21, 0.45);
  transform: rotate(-1.5deg);
}
[data-theme="dark"] .preview-card { box-shadow: 0 30px 70px -30px rgba(0, 0, 0, 0.9); }
.preview-head { display: flex; justify-content: space-between; align-items: center; }
.preview-eyebrow {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}
.preview-date {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}
.preview-person { display: flex; align-items: center; gap: 0.75rem; margin-top: 1.1rem; }
.preview-avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(145deg, #f7c8d8, #c7b7ff);
  color: #3b2b5c;
  font-weight: 800;
  font-size: 0.8rem;
  line-height: 1;
  text-align: center;
  flex: none;
}
.preview-person strong { display: block; font-size: 1rem; }
.preview-person div span { display: block; font-size: 0.8rem; color: var(--muted); }
.preview-message {
  margin-top: 1rem;
  padding: 0.85rem 1rem;
  border-radius: 12px 12px 12px 4px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  color: var(--text-soft);
  font-size: 0.88rem;
}
.preview-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; }
.sent-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--success);
  background: var(--success-soft);
  padding: 0.22rem 0.6rem;
  border-radius: 999px;
}
.sent-chip svg { width: 13px; height: 13px; }
.preview-time { font-size: 0.76rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.floating-card {
  position: absolute;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem 0.8rem;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
}
.floating-card strong { display: block; font-size: 0.78rem; }
.floating-card span:last-child { display: block; color: var(--muted); font-size: 0.72rem; }
.float-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--accent-soft);
  color: var(--accent);
  flex: none;
}
.float-icon svg { width: 15px; height: 15px; }
.float-one { top: 5%; right: -2%; transform: rotate(2deg); }
.float-two { bottom: 4%; left: -4%; transform: rotate(-2deg); }

.features { max-width: var(--max-width); margin: 0 auto; padding: clamp(2rem, 4vw, 3.5rem) clamp(1rem, 4vw, 2rem); }
.features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
.feature-card { padding: 1.4rem; }
.feature-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
  margin-bottom: 0.9rem;
}
.feature-icon svg { width: 20px; height: 20px; }
.feature-card h3 { font-size: 1rem; margin-bottom: 0.35rem; }
.feature-card p { color: var(--muted); font-size: 0.88rem; }

.how { max-width: var(--max-width); margin: 0 auto; padding: clamp(2rem, 4vw, 3.5rem) clamp(1rem, 4vw, 2rem); }
.how-inner { display: grid; grid-template-columns: 0.8fr 1.2fr; gap: 3rem; align-items: start; }
.how h2 { font-size: clamp(1.6rem, 3vw, 2.1rem); }
.how .hint { margin-top: 0.7rem; max-width: 24rem; }
.how-list { display: grid; gap: 1rem; }
.how-step { display: flex; gap: 1rem; padding: 1rem 1.1rem; }
.step-number {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 800;
  font-size: 0.82rem;
  flex: none;
}
.how-step strong { display: block; font-size: 0.95rem; }
.how-step p { color: var(--muted); font-size: 0.86rem; margin-top: 0.2rem; }

.cta-band {
  max-width: var(--max-width);
  margin: clamp(2rem, 4vw, 3.5rem) auto;
  padding: clamp(1.6rem, 3vw, 2.4rem) clamp(1.2rem, 4vw, 2.4rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--accent-soft), var(--surface));
  border: 1px solid var(--border);
}
.cta-band h2 { font-size: clamp(1.3rem, 2.6vw, 1.7rem); }
.cta-band p { color: var(--muted); font-size: 0.9rem; margin-top: 0.35rem; }

@media (max-width: 900px) {
  .home-hero { grid-template-columns: 1fr; padding-top: 2.5rem; }
  .hero-visual { min-height: 330px; margin-top: 1rem; }
  .float-one { right: 0; }
  .float-two { left: 0; }
  .features-grid { grid-template-columns: 1fr; }
  .how-inner { grid-template-columns: 1fr; gap: 1.4rem; }
  .cta-band { flex-direction: column; align-items: flex-start; }
}
@media (max-width: 640px) {
  .header-actions .btn { padding: 0.45rem 0.8rem; font-size: 0.82rem; }
  .floating-card { display: none; }
}
`;

const brandMark = `<span class="brand-mark" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z"/><path d="M3 7h18v3H3z"/><path d="M12 7v13"/><path d="M12 7C9.5 7 8 5.7 8 4a2 2 0 0 1 4 0c0 1.7-1.5 3-4 3Z"/><path d="M12 7c2.5 0 4-1.3 4-3a2 2 0 0 0-4 0c0 1.7 1.5 3 4 3Z"/></svg>
</span>`;

const googleMark = `<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.6 5.1C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>`;

export default `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="BirthdayBuzz sends birthday reminders through your own Telegram bot or WhatsApp account, at the hour you choose." />
  <title>BirthdayBuzz - Birthday reminders, your way</title>
  ${themeHead}
  <style>${baseStyles}${homeStyles}</style>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="/">${brandMark}<span>BirthdayBuzz</span></a>
      <nav class="nav-links" aria-label="Primary">
        <a href="#features">Features</a>
        <a href="#how">How it works</a>
        <a href="/privacy-policy">Privacy</a>
      </nav>
      <div class="header-actions">
        ${themeToggleButton}
        <a class="btn btn-primary btn-sm" href="/auth/google">Sign in</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="home-hero">
      <div class="hero-copy">
        <p class="pill"><span class="pill-dot"></span>Birthday reminders, minus the spreadsheet</p>
        <h1>Never miss a <em>birthday</em> again.</h1>
        <p class="hero-sub">
          BirthdayBuzz keeps the dates that matter and sends one thoughtful reminder through your own
          Telegram bot or WhatsApp account, at the hour you choose.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="/auth/google">${googleMark}Continue with Google</a>
          <a class="btn btn-secondary btn-lg" href="#how">See how it works</a>
        </div>
        <p class="hero-note">No calendar access, no ads, no shared bot. Bring your own messaging credentials.</p>
      </div>

      <div class="hero-visual" aria-hidden="true">
        <div class="glow"></div>
        <div class="preview-card">
          <div class="preview-head">
            <span class="preview-eyebrow">Upcoming</span>
            <span class="preview-date">Today</span>
          </div>
          <div class="preview-person">
            <span class="preview-avatar">AL</span>
            <div>
              <strong>Ada Lovelace</strong>
              <span>December 10</span>
            </div>
          </div>
          <div class="preview-message">Reminder: today is Ada Lovelace's birthday. Don't forget to send her a note.</div>
          <div class="preview-footer">
            <span class="sent-chip">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>
              Reminder via Telegram
            </span>
            <span class="preview-time">08:00</span>
          </div>
        </div>

        <div class="floating-card float-one">
          <span class="float-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3 1.8"/></svg>
          </span>
          <div><strong>Your timezone</strong><span>Sent at 08:00 local</span></div>
        </div>

        <div class="floating-card float-two">
          <span class="float-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 19 6v5.4c0 4.2-2.9 7.4-7 9.1-4.1-1.7-7-4.9-7-9.1V6l7-2.5Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>
          </span>
          <div><strong>Encrypted keys</strong><span>AES-256-GCM at rest</span></div>
        </div>
      </div>
    </section>

    <section class="features" id="features">
      <div class="features-grid">
        <article class="card feature-card">
          <span class="feature-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21 3-9.4 9.4"/><path d="M21 3 14 21l-2.4-8.6L3 10 21 3Z"/></svg>
          </span>
          <h3>Your own bot</h3>
          <p>Connect a Telegram bot you control. BirthdayBuzz never asks for a shared token or a public bot.</p>
        </article>
        <article class="card feature-card">
          <span class="feature-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a8 8 0 0 1-8 8H5.5L3 22v-6.5a8 8 0 0 1 8-8h2a7 7 0 0 1 7 4Z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/></svg>
          </span>
          <h3>WhatsApp, your way</h3>
          <p>Use your own Twilio account or Meta Cloud API number. Templates and free-form messages are supported.</p>
        </article>
        <article class="card feature-card">
          <span class="feature-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.9"/><path d="M4 4 2.5 5.5M20 4l1.5 1.5"/></svg>
          </span>
          <h3>Sent on your clock</h3>
          <p>Pick a timezone and an hour. Reminders go out once a day, on the right day, at the right local time.</p>
        </article>
      </div>
    </section>

    <section class="how" id="how">
      <div class="how-inner">
        <div>
          <p class="eyebrow">How it works</p>
          <h2>Three minutes to set up. Then it just runs.</h2>
          <p class="hint">No CSV imports, no calendar permissions, no spreadsheet to keep in sync.</p>
        </div>
        <div class="how-list">
          <div class="card how-step">
            <span class="step-number">1</span>
            <div><strong>Sign in with Google</strong><p>Only your basic profile is requested. BirthdayBuzz never reads your calendar.</p></div>
          </div>
          <div class="card how-step">
            <span class="step-number">2</span>
            <div><strong>Add the birthdays you care about</strong><p>Name, month, day, an optional year and a note for gift ideas.</p></div>
          </div>
          <div class="card how-step">
            <span class="step-number">3</span>
            <div><strong>Connect Telegram or WhatsApp</strong><p>Paste your own credentials, send a test message, and choose your reminder hour.</p></div>
          </div>
        </div>
      </div>
    </section>

    <section class="cta-band">
      <div>
        <h2>Ready when you are.</h2>
        <p>Sign in, add a birthday, connect a channel. It takes a couple of minutes.</p>
      </div>
      <a class="btn btn-primary" href="/auth/google">${googleMark}Continue with Google</a>
    </section>
  </main>

  <footer class="site-footer">
    <span>&copy; 2026 BirthdayBuzz</span>
    <div>
      <a href="/privacy-policy">Privacy policy</a>
      <a href="https://github.com/infinit10/birthday-buzz" target="_blank" rel="noopener noreferrer">GitHub</a>
    </div>
  </footer>

  ${themeToggleScript}
</body>
</html>`;
