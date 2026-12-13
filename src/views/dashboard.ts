/**
 * Dashboard shell. User-specific data is loaded from the JSON API at runtime,
 * so no user content is interpolated into this HTML string.
 */
export default `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard - BirthdayBuzz</title>
  <style>
    :root { --blue: #007acc; --blue-dark: #005b99; --bg: #eaf6ff; --card: #ffffff; --text: #333; --muted: #666; --danger: #b42318; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; background: var(--bg); color: var(--text); }
    header { background: var(--blue); color: white; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    header a { color: white; text-decoration: none; font-size: 1.25em; font-weight: 600; }
    .header-right { display: flex; align-items: center; gap: 14px; font-size: .9em; }
    .header-right button { background: rgba(255,255,255,.16); color: white; border: 1px solid rgba(255,255,255,.45); border-radius: 6px; padding: 6px 12px; cursor: pointer; }
    .header-right button:hover { background: rgba(255,255,255,.28); }
    main { max-width: 900px; margin: 24px auto 60px; padding: 0 16px; display: grid; gap: 24px; }
    section { background: var(--card); border-radius: 10px; padding: 20px 22px; box-shadow: 0 4px 16px rgba(0,0,0,.06); }
    h2 { margin: 0 0 4px; font-size: 1.2em; }
    .hint { color: var(--muted); font-size: .9em; margin: 0 0 16px; }
    form.reminder-form { display: grid; grid-template-columns: 2fr 1fr 90px 110px 2fr auto; gap: 10px; align-items: end; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: .8em; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
    input, select, textarea { font: inherit; padding: 8px 10px; border: 1px solid #c9d7e3; border-radius: 6px; background: #fff; color: var(--text); width: 100%; }
    input:focus, select:focus, textarea:focus { outline: 2px solid rgba(0,122,204,.35); border-color: var(--blue); }
    button.primary { background: var(--blue); color: white; border: none; border-radius: 6px; padding: 9px 18px; font: inherit; cursor: pointer; white-space: nowrap; }
    button.primary:hover { background: var(--blue-dark); }
    button.secondary { background: #fff; color: var(--blue); border: 1px solid var(--blue); border-radius: 6px; padding: 9px 16px; font: inherit; cursor: pointer; }
    .form-actions { display: flex; gap: 8px; }
    ul.reminder-list { list-style: none; margin: 20px 0 0; padding: 0; display: grid; gap: 10px; }
    ul.reminder-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid #e1eaf2; border-radius: 8px; padding: 12px 14px; }
    .reminder-main { min-width: 0; }
    .reminder-name { font-weight: 600; }
    .reminder-date { color: var(--muted); font-size: .9em; }
    .reminder-notes { color: var(--muted); font-size: .85em; margin-top: 2px; overflow-wrap: anywhere; }
    .row-actions { display: flex; gap: 8px; flex-shrink: 0; }
    .row-actions button { font: inherit; font-size: .85em; border-radius: 6px; padding: 5px 12px; cursor: pointer; border: 1px solid #c9d7e3; background: #fff; }
    .row-actions .edit { color: var(--blue); }
    .row-actions .delete { color: var(--danger); border-color: #f1c0bb; }
    .empty { color: var(--muted); padding: 18px 0 4px; }
    .placeholder { color: var(--muted); font-size: .92em; }
    .steps { margin: 0 0 16px; padding-left: 22px; color: var(--muted); font-size: .9em; display: grid; gap: 6px; }
    .steps code { background: #f1f6fa; border: 1px solid #e1eaf2; border-radius: 4px; padding: 1px 5px; color: var(--text); }
    .steps a { color: var(--blue); }
    form.channel-form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 10px; align-items: end; }
    form.channel-form .wide { grid-column: 1 / -1; }
    .discover-row { display: flex; gap: 10px; align-items: center; }
    .discover-row select { max-width: 280px; }
    .channel-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
    .channel-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid #e1eaf2; border-radius: 8px; padding: 12px 14px; }
    .channel-title { font-weight: 600; }
    .channel-meta { color: var(--muted); font-size: .85em; overflow-wrap: anywhere; }
    .badge { display: inline-block; font-size: .72em; text-transform: uppercase; letter-spacing: .05em; border-radius: 999px; padding: 2px 8px; margin-left: 8px; }
    .badge.active { background: #e6f4ea; color: #1e7b34; }
    .badge.invalid { background: #fdecea; color: var(--danger); }
    .badge.unverified { background: #fff4e5; color: #8a5300; }
    .channel-status { margin-top: 12px; font-size: .9em; color: var(--muted); }
    .channel-status.error { color: var(--danger); }
    .channel-status.success { color: #1e7b34; }
    form.settings-form { display: grid; grid-template-columns: 2fr 1fr auto; gap: 10px; align-items: end; }
    .field-hint { font-size: .78em; color: var(--muted); text-transform: none; letter-spacing: 0; }
    .channel-setup { margin-top: 22px; border-top: 1px solid #e1eaf2; padding-top: 16px; }
    .channel-setup summary { cursor: pointer; color: var(--blue); font-weight: 600; }
    .channel-setup .hint { margin: 10px 0 14px; }
    .account-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .button-link { display: inline-block; text-decoration: none; padding: 9px 16px; border: 1px solid var(--blue); border-radius: 6px; color: var(--blue); background: #fff; }
    .button-link:hover { background: #f1f8fd; }
    button.danger { background: #fff; color: var(--danger); border: 1px solid #f1c0bb; border-radius: 6px; padding: 9px 16px; font: inherit; cursor: pointer; }
    button.danger:hover { background: #fdecea; }
    #toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); background: #1f3b4d; color: #fff; padding: 10px 18px; border-radius: 8px; opacity: 0; pointer-events: none; transition: opacity .25s ease; z-index: 10; }
    #toast.show { opacity: 1; }
    #toast.error { background: var(--danger); }
    @media (max-width: 760px) {
      form.reminder-form { grid-template-columns: 1fr 1fr; }
      form.reminder-form .wide { grid-column: 1 / -1; }
      .form-actions { grid-column: 1 / -1; }
    }
  </style>
</head>
<body>
  <header>
    <a href="/dashboard">BirthdayBuzz</a>
    <div class="header-right">
      <span id="user-label">Loading…</span>
      <form action="/auth/logout" method="post" style="margin:0">
        <button type="submit">Sign out</button>
      </form>
    </div>
  </header>

  <main>
    <section>
      <h2>Birthday reminders</h2>
      <p class="hint">Add the people you never want to forget. Reminders are sent in your configured timezone.</p>

      <form class="reminder-form" id="reminder-form" autocomplete="off">
        <label class="wide">Name
          <input name="name" id="field-name" maxlength="100" required placeholder="Ada Lovelace" />
        </label>
        <label>Month
          <select name="month" id="field-month" required>
            <option value="1">January</option><option value="2">February</option>
            <option value="3">March</option><option value="4">April</option>
            <option value="5">May</option><option value="6">June</option>
            <option value="7">July</option><option value="8">August</option>
            <option value="9">September</option><option value="10">October</option>
            <option value="11">November</option><option value="12">December</option>
          </select>
        </label>
        <label>Day
          <input name="day" id="field-day" type="number" min="1" max="31" required />
        </label>
        <label>Year (optional)
          <input name="year" id="field-year" type="number" min="1900" max="2100" placeholder="—" />
        </label>
        <label class="wide">Notes (optional)
          <input name="notes" id="field-notes" maxlength="500" placeholder="Gift ideas, favourite cake…" />
        </label>
        <div class="form-actions">
          <button class="primary" type="submit" id="submit-button">Add reminder</button>
          <button class="secondary" type="button" id="cancel-button" hidden>Cancel</button>
        </div>
      </form>

      <ul class="reminder-list" id="reminder-list"></ul>
      <p class="empty" id="empty-state" hidden>No reminders yet. Add your first birthday above.</p>
    </section>

    <section>
      <h2>Delivery schedule</h2>
      <p class="hint">Reminders are sent once a day when the clock in your timezone reaches the selected hour.</p>
      <form class="settings-form" id="settings-form" autocomplete="off">
        <label>Timezone
          <input id="timezone" name="timezone" placeholder="Asia/Kolkata" required />
          <span class="field-hint" id="timezone-hint"></span>
        </label>
        <label>Send at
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
        <div class="form-actions">
          <button class="primary" type="submit">Save schedule</button>
        </div>
      </form>
      <div id="settings-status" class="channel-status"></div>
    </section>

    <section>
      <h2>Delivery channels</h2>
      <p class="hint">Bring your own Telegram bot or WhatsApp account. Credentials are encrypted before they are stored and are never shown again.</p>

      <ol class="steps">
        <li>Open <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer">@BotFather</a>, send <code>/newbot</code> and copy the bot token.</li>
        <li>Open your new bot in Telegram and send it <code>/start</code>.</li>
        <li>Paste the token below and click “Find my chat”, or enter your chat ID manually.</li>
      </ol>

      <form class="channel-form" id="telegram-form" autocomplete="off">
        <label class="wide">Bot token
          <input name="botToken" id="bot-token" type="password" placeholder="123456789:ABC…" required />
        </label>
        <div class="wide discover-row">
          <button class="secondary" type="button" id="discover-button">Find my chat</button>
          <select id="chat-select" hidden></select>
        </div>
        <label>Chat ID
          <input name="recipient" id="chat-id" placeholder="123456789" required />
        </label>
        <label>Label (optional)
          <input name="label" id="channel-label" maxlength="60" placeholder="My Telegram" />
        </label>
        <div class="form-actions">
          <button class="primary" type="submit" id="connect-button">Connect Telegram</button>
        </div>
      </form>

      <p class="empty" id="channel-empty" hidden>No channels connected yet.</p>
      <ul class="channel-list" id="channel-list"></ul>
      <div id="channel-status" class="channel-status"></div>

      <details class="channel-setup">
        <summary>Connect WhatsApp with Twilio (BYOK)</summary>
        <p class="hint">Use your own Twilio account. For the WhatsApp sandbox, first send the join code from your phone to the Twilio sandbox number.</p>
        <form class="channel-form" id="twilio-form" autocomplete="off">
          <label>Account SID
            <input id="twilio-sid" placeholder="AC…" required />
          </label>
          <label>Auth token
            <input id="twilio-token" type="password" placeholder="Your auth token" required />
          </label>
          <label>Sender (From)
            <input id="twilio-from" placeholder="+14155238886" required />
          </label>
          <label>Your WhatsApp number (To)
            <input id="twilio-to" placeholder="+919876543210" required />
          </label>
          <label>Content SID (optional template)
            <input id="twilio-content-sid" placeholder="HX…" />
          </label>
          <label>Label (optional)
            <input id="twilio-label" maxlength="60" placeholder="My WhatsApp" />
          </label>
          <div class="form-actions">
            <button class="primary" type="submit">Connect WhatsApp</button>
          </div>
        </form>
        <div id="twilio-status" class="channel-status"></div>
      </details>

      <details class="channel-setup">
        <summary>Connect WhatsApp with Meta Cloud API (BYOK)</summary>
        <p class="hint">Create a Meta app with the WhatsApp product, generate a system-user access token and note the phone number ID. Business-initiated reminders need an approved template with a <code>{{1}}</code> body variable for the person's name.</p>
        <form class="channel-form" id="meta-form" autocomplete="off">
          <label>Access token
            <input id="meta-token" type="password" placeholder="EAAG…" required />
          </label>
          <label>Phone number ID
            <input id="meta-phone-id" placeholder="123456789012345" required />
          </label>
          <label>Your WhatsApp number (To)
            <input id="meta-to" placeholder="+919876543210" required />
          </label>
          <label>Template name
            <input id="meta-template" placeholder="birthday_reminder" />
          </label>
          <label>Template language
            <input id="meta-language" placeholder="en_US" value="en_US" />
          </label>
          <label>Label (optional)
            <input id="meta-label" maxlength="60" placeholder="My WhatsApp" />
          </label>
          <div class="form-actions">
            <button class="primary" type="submit">Connect with Meta</button>
          </div>
        </form>
        <div id="meta-status" class="channel-status"></div>
      </details>
    </section>

    <section>
      <h2>Your data</h2>
      <p class="hint">Download a JSON copy of your reminders, connected channels and recent delivery history. Deleting your account removes all of this data immediately and cannot be undone.</p>
      <div class="account-actions">
        <a class="secondary button-link" href="/api/account/export">Export my data</a>
        <button class="danger" type="button" id="delete-account">Delete account</button>
      </div>
      <div id="account-status" class="channel-status"></div>
      <p class="hint" style="margin-top:14px"><a href="/privacy-policy">Read the privacy policy</a></p>
    </section>
  </main>

  <div id="toast" role="status" aria-live="polite"></div>

  <script>
    const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    const state = { reminders: [], editingId: null };

    const listEl = document.getElementById('reminder-list');
    const emptyEl = document.getElementById('empty-state');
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

    function dateLabel(reminder) {
      const base = MONTHS[reminder.month] + ' ' + reminder.day;
      return reminder.year ? base + ', ' + reminder.year : base;
    }

    function render() {
      listEl.replaceChildren();
      emptyEl.hidden = state.reminders.length > 0;

      for (const reminder of state.reminders) {
        const item = document.createElement('li');

        const main = document.createElement('div');
        main.className = 'reminder-main';

        const name = document.createElement('div');
        name.className = 'reminder-name';
        name.textContent = reminder.name;

        const date = document.createElement('div');
        date.className = 'reminder-date';
        date.textContent = dateLabel(reminder);

        main.append(name, date);

        if (reminder.notes) {
          const notes = document.createElement('div');
          notes.className = 'reminder-notes';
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
        item.append(main, actions);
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
      if (!confirm('Delete the reminder for ' + reminder.name + '?')) return;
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

    function renderChannels() {
      channelListEl.replaceChildren();
      channelEmptyEl.hidden = channelState.channels.length > 0;

      for (const channel of channelState.channels) {
        const item = document.createElement('li');

        const main = document.createElement('div');
        main.className = 'reminder-main';

        const title = document.createElement('div');
        title.className = 'channel-title';
        title.textContent = channel.label;

        const badge = document.createElement('span');
        badge.className = 'badge ' + channel.status;
        badge.textContent = channel.status;
        title.append(badge);

        const meta = document.createElement('div');
        meta.className = 'channel-meta';
        meta.textContent = channelTypeLabel(channel.type) + ' · ' + channel.recipient;

        main.append(title, meta);

        if (channel.lastError) {
          const error = document.createElement('div');
          error.className = 'channel-meta';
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
      if (!confirm('Remove the ' + channel.label + ' channel?')) return;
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

    function applySettings(user) {
      timezoneEl.value = user.timezone || 'UTC';
      sendHourEl.value = String(user.sendHour ?? 8);

      let detected = '';
      try {
        detected = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch (_) {
        detected = '';
      }
      timezoneHintEl.textContent =
        detected && detected !== timezoneEl.value ? 'Detected in this browser: ' + detected : '';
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
    const accountStatusEl = document.getElementById('account-status');

    deleteAccountButton.addEventListener('click', async () => {
      if (!confirm('Delete your account and all reminders, channels and delivery history?')) return;
      const confirmation = prompt('Type DELETE to permanently delete your account:');
      if (confirmation !== 'DELETE') {
        accountStatusEl.textContent = 'Account not deleted.';
        accountStatusEl.className = 'channel-status';
        return;
      }

      deleteAccountButton.disabled = true;
      accountStatusEl.textContent = 'Deleting your account…';
      accountStatusEl.className = 'channel-status';
      try {
        await api('/api/account', { method: 'DELETE' });
        window.location.href = '/';
      } catch (error) {
        accountStatusEl.textContent = error.message;
        accountStatusEl.className = 'channel-status error';
        deleteAccountButton.disabled = false;
      }
    });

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
</body>
</html>`;
