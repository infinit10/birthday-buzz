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
      <h2>Delivery channels</h2>
      <p class="placeholder">Telegram and WhatsApp (BYOK) channel setup is coming next. Your reminders are already saved to your account.</p>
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

    async function init() {
      try {
        const me = await api('/api/me');
        document.getElementById('user-label').textContent =
          me.user.name ? me.user.name + ' (' + me.user.email + ')' : me.user.email;
        await loadReminders();
      } catch (error) {
        toast(error.message, true);
      }
    }

    init();
  </script>
</body>
</html>`;
