/**
 * *********************************************************************************************************************************
 *  Privacy Policy Page (accessed via /privacy-policy)                                                                             *
 *  Cloudflare does not have support for bundling html content in its runtime, hence we store it as a string literal in a ts file  *
 *  which can then be imported and passed in directly to the Response context                                                      *
 * *********************************************************************************************************************************
 */

export default `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <title>Privacy Policy - BirthdayBuzz</title>
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
        Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
      background-color: #eaf6ff;
      color: #333;
    }

    header {
      background-color: #007acc;
      color: white;
      padding: 16px 32px;
      font-size: 1.5em;
      position: fixed;
      top: 0;
      width: 100%;
      z-index: 1000;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .container {
      margin: 100px auto 40px;
      padding: 0 32px;
      max-width: 800px;
    }

    h1,
    h2 {
      color: #005b99;
    }

    h1 {
      margin-top: 0;
    }

    ul {
      padding-left: 20px;
    }

    a {
      color: #005b99;
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
    }

    footer {
      margin-top: 60px;
      font-size: 0.9em;
      text-align: center;
      color: #666;
    }
  </style>
</head>

<body>

  <header>
    Privacy Policy
  </header>

  <div class="container">
    <h1>Privacy Policy</h1>
    <p><strong>Last updated:</strong> December 13, 2026</p>

    <p><strong>BirthdayBuzz</strong> is a small, self-hosted birthday reminder application. You sign in with Google,
      add the birthdays you care about, and connect your own messaging account so BirthdayBuzz can send you a reminder
      on the day. This page explains what is stored and who processes it.</p>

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
    <p>If you have questions or want your data removed, use the account controls in the dashboard or contact the
      operator of the BirthdayBuzz instance you are using.</p>

    <footer>
      &copy; 2026 BirthdayBuzz. All rights reserved.
    </footer>
  </div>

</body>

</html>`