/**
 * Privacy Policy page (accessed via /privacy-policy). Rendered from a string
 * literal because the Worker runtime does not bundle standalone HTML files.
 */
import { baseStyles, themeHead, themeToggleButton, themeToggleScript } from './theme';

const brandMark = `<span class="brand-mark" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z"/><path d="M3 7h18v3H3z"/><path d="M12 7v13"/><path d="M12 7C9.5 7 8 5.7 8 4a2 2 0 0 1 4 0c0 1.7-1.5 3-4 3Z"/><path d="M12 7c2.5 0 4-1.3 4-3a2 2 0 0 0-4 0c0 1.7 1.5 3 4 3Z"/></svg>
</span>`;

const privacyStyles = `
.legal-wrap {
  max-width: 820px;
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 3.5rem) clamp(1rem, 4vw, 2rem) 4rem;
}
.legal-head { margin-bottom: 1.6rem; }
.legal-head h1 { margin-top: 0.5rem; font-size: clamp(1.8rem, 4vw, 2.5rem); }
.legal-head p { margin-top: 0.55rem; color: var(--muted); font-size: 0.9rem; }
.legal-card { padding: clamp(1.2rem, 3vw, 2rem); }
.legal-card h2:first-of-type { margin-top: 0; }
`;

export default `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="What BirthdayBuzz stores, how your data is processed, and the controls you have." />
  <title>Privacy Policy - BirthdayBuzz</title>
  ${themeHead}
  <style>${baseStyles}${privacyStyles}</style>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="/">${brandMark}<span>BirthdayBuzz</span></a>
      <div class="header-actions">
        ${themeToggleButton}
        <a class="btn btn-secondary btn-sm" href="/">Back to home</a>
      </div>
    </div>
  </header>

  <main id="main" class="legal-wrap">
    <div class="legal-head">
      <p class="eyebrow">Legal</p>
      <h1>Privacy Policy</h1>
      <p><strong>Last updated:</strong> December 14, 2026</p>
    </div>

    <article class="card legal-card prose">
      <p><strong>BirthdayBuzz</strong> is a hosted birthday reminder service. You sign in with Google,
        add the birthdays you care about, and connect your own messaging account so BirthdayBuzz can send you a reminder
        on the day. This page explains what is stored, how it is processed and the controls you have.</p>

      <h2>What We Store</h2>
      <p>BirthdayBuzz stores only the data needed to run the service:</p>
      <ul>
        <li>Your Google account ID, e-mail address, display name and avatar URL.</li>
        <li>The birthday reminders you create (name, month, day, optional year and notes).</li>
        <li>Your timezone and preferred send hour.</li>
        <li>The messaging channels you connect and a short history of delivery attempts.</li>
        <li>A random session token, stored hashed, to keep you signed in.</li>
      </ul>

      <h2>Messaging Credentials</h2>
      <p>BirthdayBuzz uses a bring-your-own-key model. Telegram bot tokens, Twilio account credentials and Meta access
        tokens that you provide are encrypted with AES-GCM before they are written to the database. They are decrypted
        only to send a message you asked for, and they are never returned by the API or shown in the dashboard.</p>

      <h2>What We Access</h2>
      <p>Google sign-in requests only your basic profile (<code>openid</code>, <code>email</code> and
        <code>profile</code> scopes). BirthdayBuzz does not read your Google Calendar or any other Google data.</p>

      <h2>Third-Party Services</h2>
      <p>Depending on the channels you connect, BirthdayBuzz sends messages through:</p>
      <ul>
        <li>Telegram Bot API (your own bot).</li>
        <li>Twilio (your own account) for WhatsApp.</li>
        <li>Meta WhatsApp Cloud API (your own app and phone number).</li>
        <li>Google OAuth for sign-in and Cloudflare for hosting and storage.</li>
      </ul>
      <p>These providers receive the recipient identifier and the reminder text needed to deliver your message, and
        process it under their own terms and privacy policies.</p>

      <h2>Cookies</h2>
      <p>BirthdayBuzz sets a single <code>bb_session</code> cookie. It is HTTP-only, SameSite=Lax, and used only to keep
        you signed in. There are no advertising or analytics cookies.</p>

      <h2>Your Choices</h2>
      <p>From the dashboard you can export a JSON copy of your reminders, channels and delivery history, or delete your
        account. Deleting your account permanently removes your profile, reminders, channels, encrypted credentials,
        delivery history and sessions.</p>

      <h2>Security</h2>
      <p>Traffic is served over HTTPS. Sessions are random tokens stored as SHA-256 hashes, state-changing requests are
        checked for same-origin, and channel credentials are encrypted at rest. No system is perfectly secure, so please
        use credentials scoped to this application where your provider allows it.</p>

      <h2>Changes to This Policy</h2>
      <p>We may update this Privacy Policy from time to time. Significant changes will be communicated on the hosted site
        or through the reminder channel you configured.</p>

      <h2>Contact</h2>
      <p>If you have questions, want to exercise your data rights, or want your data removed, use the account controls
        in the dashboard or contact us by opening an issue on the
        <a href="https://github.com/infinit10/birthday-buzz/issues" target="_blank" rel="noopener noreferrer">BirthdayBuzz GitHub repository</a>.</p>
    </article>

    <footer class="site-footer" style="margin-top:1.5rem">
      <span>&copy; 2026 BirthdayBuzz. All rights reserved.</span>
      <div>
        <a href="/">Home</a>
        <a href="https://github.com/infinit10/birthday-buzz" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </footer>
  </main>

  ${themeToggleScript}
</body>
</html>`;
