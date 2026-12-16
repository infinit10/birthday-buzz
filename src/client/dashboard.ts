/**
 * Dashboard client. Bundled by `scripts/build-client.mjs` and served from
 * `/dashboard.js`; the Worker keeps rendering the HTML shell.
 */
import { MONTHS, MONTHS_SHORT, dateLabel, formatLastSent, formatNextSend, pad2 } from './format';

interface Reminder {
	id: string;
	name: string;
	month: number;
	day: number;
	year: number | null;
	notes: string | null;
}

interface Channel {
	id: string;
	type: string;
	label: string;
	recipient: string;
	status: string;
	lastError: string | null;
}

interface Settings {
	timezone: string;
	sendHour: number;
	template: string | null;
}

interface MeResponse {
	user: { name?: string | null; email: string };
}

interface SettingsResponse {
	settings: Settings;
	defaultTemplate: string;
}

interface RemindersResponse {
	reminders: Reminder[];
}

interface ChannelsResponse {
	channels: Channel[];
}

interface StatusResponse {
	status: {
		active: boolean;
		nextSend: { date: string; hour: number; name: string } | null;
		lastSentAt: string | null;
		hasReminders: boolean;
		hasActiveChannel: boolean;
	};
}

interface ConfirmOptions {
	title: string;
	description: string;
	confirmLabel?: string;
}

function el<T extends HTMLElement>(id: string): T {
	const node = document.getElementById(id);
	if (!node) throw new Error(`Missing element #${id}`);
	return node as T;
}

function errorText(error: unknown): string {
	return error instanceof Error ? error.message : 'Request failed';
}

export function initDashboard(): void {
	const state: { reminders: Reminder[]; editingId: string | null } = {
		reminders: [],
		editingId: null,
	};

	const listEl = el<HTMLUListElement>('reminder-list');
	const emptyEl = el<HTMLElement>('empty-state');
	const countEl = el<HTMLElement>('reminder-count');
	const addReminderEl = el<HTMLButtonElement>('add-reminder');
	const emptyAddEl = el<HTMLButtonElement>('empty-add-reminder');
	const toastEl = el<HTMLElement>('toast');
	const userLabelEl = el<HTMLElement>('user-label');
	const loaderEl = document.getElementById('app-loader');
	const progressEl = document.getElementById('app-progress');

	let toastTimer: number | undefined;
	let pendingRequests = 0;
	let initialLoading = true;

	function updateProgress(): void {
		if (!progressEl) return;
		progressEl.hidden = initialLoading || pendingRequests === 0;
	}

	function toast(message: string, isError = false): void {
		toastEl.textContent = message;
		toastEl.classList.toggle('error', isError);
		toastEl.classList.add('show');
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2600);
	}

	async function api<T>(
		path: string,
		options: RequestInit = {},
		quiet = false,
	): Promise<T> {
		// The full-screen loader covers the first load; later requests show a
		// slim progress bar at the top of the page.
		const tracked = !quiet && !initialLoading;
		if (tracked) {
			pendingRequests += 1;
			updateProgress();
		}
		try {
			const response = await fetch(path, {
				credentials: 'same-origin',
				headers: { 'content-type': 'application/json' },
				...options,
			});
			const data = (await response.json().catch(() => ({}))) as T & { error?: string };
			if (response.status === 401) {
				window.location.href = '/';
				throw new Error('Not signed in');
			}
			if (!response.ok) throw new Error(data.error || 'Request failed');
			return data;
		} finally {
			if (tracked) {
				pendingRequests = Math.max(0, pendingRequests - 1);
				updateProgress();
			}
		}
	}

	// Confirmation dialog shared by reminder and channel deletions.

	const confirmDialogEl = el<HTMLDialogElement>('confirm-dialog');
	const confirmFormEl = el<HTMLFormElement>('confirm-form');
	const confirmTitleEl = el<HTMLElement>('confirm-title');
	const confirmDescriptionEl = el<HTMLElement>('confirm-description');
	const confirmSubmitEl = el<HTMLButtonElement>('confirm-submit');
	const confirmCancelEl = el<HTMLButtonElement>('confirm-cancel');
	let confirmResolver: ((value: boolean) => void) | null = null;

	function finishConfirmation(result: boolean): void {
		const resolve = confirmResolver;
		confirmResolver = null;
		if (confirmDialogEl.open) confirmDialogEl.close();
		if (resolve) resolve(result);
	}

	function askForConfirmation({
		title,
		description,
		confirmLabel = 'Delete',
	}: ConfirmOptions): Promise<boolean> {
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

	// Reminders: list plus an add/edit dialog.

	const reminderDialogEl = el<HTMLDialogElement>('reminder-dialog');
	const reminderTitleEl = el<HTMLElement>('reminder-dialog-title');
	const reminderFormEl = el<HTMLFormElement>('reminder-form');
	const reminderSubmitEl = el<HTMLButtonElement>('submit-button');
	const reminderCancelEl = el<HTMLButtonElement>('cancel-button');
	const reminderStatusEl = el<HTMLElement>('reminder-status');

	const fields = {
		name: el<HTMLInputElement>('field-name'),
		month: el<HTMLSelectElement>('field-month'),
		day: el<HTMLInputElement>('field-day'),
		year: el<HTMLInputElement>('field-year'),
		notes: el<HTMLInputElement>('field-notes'),
	};

	function setReminderStatus(message: string, kind = ''): void {
		reminderStatusEl.textContent = message || '';
		reminderStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
	}

	function renderReminders(): void {
		listEl.replaceChildren();
		emptyEl.hidden = state.reminders.length > 0;
		countEl.textContent = String(state.reminders.length);

		for (const reminder of state.reminders) {
			const item = document.createElement('li');

			const chip = document.createElement('span');
			chip.className = 'date-chip';
			const chipMonth = document.createElement('span');
			chipMonth.className = 'm';
			chipMonth.textContent = MONTHS_SHORT[reminder.month] ?? '';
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
			remove.addEventListener('click', () => {
				void removeReminder(reminder);
			});

			actions.append(edit, remove);
			item.append(chip, main, actions);
			listEl.append(item);
		}
	}

	function resetForm(): void {
		state.editingId = null;
		reminderFormEl.reset();
		fields.month.value = '1';
		reminderSubmitEl.textContent = 'Add reminder';
		reminderTitleEl.textContent = 'Add reminder';
		setReminderStatus('');
	}

	function openAddReminder(): void {
		resetForm();
		if (!reminderDialogEl.open) reminderDialogEl.showModal();
		fields.name.focus();
	}

	function closeReminderDialog(): void {
		if (reminderDialogEl.open) reminderDialogEl.close();
	}

	function startEdit(reminder: Reminder): void {
		state.editingId = reminder.id;
		fields.name.value = reminder.name;
		fields.month.value = String(reminder.month);
		fields.day.value = String(reminder.day);
		fields.year.value = reminder.year ? String(reminder.year) : '';
		fields.notes.value = reminder.notes ?? '';
		reminderSubmitEl.textContent = 'Save changes';
		reminderTitleEl.textContent = 'Edit reminder';
		setReminderStatus('');
		if (!reminderDialogEl.open) reminderDialogEl.showModal();
		fields.name.focus();
	}

	function payload(): Record<string, unknown> {
		return {
			name: fields.name.value,
			month: Number(fields.month.value),
			day: Number(fields.day.value),
			year: fields.year.value === '' ? null : Number(fields.year.value),
			notes: fields.notes.value,
		};
	}

	addReminderEl.addEventListener('click', openAddReminder);
	emptyAddEl.addEventListener('click', openAddReminder);
	reminderCancelEl.addEventListener('click', closeReminderDialog);

	reminderDialogEl.addEventListener('cancel', (event) => {
		event.preventDefault();
		closeReminderDialog();
	});

	reminderDialogEl.addEventListener('click', (event) => {
		if (event.target === reminderDialogEl) closeReminderDialog();
	});

	reminderDialogEl.addEventListener('close', resetForm);

	reminderFormEl.addEventListener('submit', async (event) => {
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
			closeReminderDialog();
			await refreshData();
		} catch (error) {
			setReminderStatus(errorText(error), 'error');
		}
	});

	async function removeReminder(reminder: Reminder): Promise<void> {
		const confirmed = await askForConfirmation({
			title: 'Delete reminder?',
			description: 'Remove the birthday reminder for ' + reminder.name + '? This cannot be undone.',
			confirmLabel: 'Delete reminder',
		});
		if (!confirmed) return;
		try {
			await api('/api/reminders/' + encodeURIComponent(reminder.id), { method: 'DELETE' });
			toast('Reminder deleted');
			if (state.editingId === reminder.id) closeReminderDialog();
			await refreshData();
		} catch (error) {
			toast(errorText(error), true);
		}
	}

	async function loadReminders(): Promise<void> {
		const data = await api<RemindersResponse>('/api/reminders');
		state.reminders = data.reminders;
		renderReminders();
	}

	// Channels.

	const channelState: { channels: Channel[] } = { channels: [] };
	const telegramForm = el<HTMLFormElement>('telegram-form');
	const botTokenEl = el<HTMLInputElement>('bot-token');
	const chatSelectEl = el<HTMLSelectElement>('chat-select');
	const chatIdEl = el<HTMLInputElement>('chat-id');
	const channelLabelEl = el<HTMLInputElement>('channel-label');
	const discoverButton = el<HTMLButtonElement>('discover-button');
	const channelListEl = el<HTMLUListElement>('channel-list');
	const channelEmptyEl = el<HTMLElement>('channel-empty');
	const channelStatusEl = el<HTMLElement>('channel-status');
	const telegramStatusEl = el<HTMLElement>('telegram-status');

	function setChannelStatus(message: string, kind = ''): void {
		channelStatusEl.textContent = message || '';
		channelStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
	}

	function setTelegramStatus(message: string, kind = ''): void {
		telegramStatusEl.textContent = message || '';
		telegramStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
	}

	function channelTypeLabel(type: string): string {
		if (type === 'telegram') return 'Telegram';
		if (type === 'whatsapp_twilio') return 'WhatsApp (Twilio)';
		if (type === 'whatsapp_meta') return 'WhatsApp (Meta)';
		return type;
	}

	function channelIcon(type: string): HTMLSpanElement {
		const span = document.createElement('span');
		span.className = 'channel-icon';
		span.innerHTML =
			type === 'telegram'
				? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-9.4 9.4"/><path d="M21 3 14 21l-2.4-8.6L3 10 21 3Z"/></svg>'
				: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5.5L3 22v-6.5a8 8 0 0 1 8-8h2a7 7 0 0 1 7 4Z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/></svg>';
		return span;
	}

	function renderChannels(): void {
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
			test.addEventListener('click', () => {
				void testChannel(channel, test);
			});

			const remove = document.createElement('button');
			remove.type = 'button';
			remove.className = 'delete';
			remove.textContent = 'Remove';
			remove.addEventListener('click', () => {
				void removeChannel(channel);
			});

			actions.append(test, remove);
			item.append(main, actions);
			channelListEl.append(item);
		}
	}

	async function loadChannels(): Promise<void> {
		const data = await api<ChannelsResponse>('/api/channels');
		channelState.channels = data.channels;
		renderChannels();
	}

	async function refreshData(): Promise<void> {
		// Load the primary lists independently so one failing endpoint cannot
		// hide reminders or channels. The status card is refreshed separately.
		const results = await Promise.allSettled([loadReminders(), loadChannels()]);
		await loadStatus();
		const failed = results.find((result) => result.status === 'rejected');
		if (failed && failed.status === 'rejected') throw failed.reason;
	}

	async function testChannel(channel: Channel, button: HTMLButtonElement): Promise<void> {
		button.disabled = true;
		setChannelStatus('Sending a test message to ' + channel.label + '…');
		try {
			const result = await api<{ ok: boolean; error?: string }>(
				'/api/channels/' + encodeURIComponent(channel.id) + '/test',
				{
					method: 'POST',
					body: '{}',
				},
			);
			if (result.ok) {
				setChannelStatus('Test message sent. Check ' + channel.label + '.', 'success');
				toast('Test message sent');
			} else {
				setChannelStatus(result.error || 'Test message failed', 'error');
			}
			await refreshData();
		} catch (error) {
			setChannelStatus(errorText(error), 'error');
		} finally {
			button.disabled = false;
		}
	}

	async function removeChannel(channel: Channel): Promise<void> {
		const confirmed = await askForConfirmation({
			title: 'Remove channel?',
			description: 'Disconnect ' + channel.label + '? Reminders will stop sending through it.',
			confirmLabel: 'Remove channel',
		});
		if (!confirmed) return;
		try {
			await api('/api/channels/' + encodeURIComponent(channel.id), { method: 'DELETE' });
			toast('Channel removed');
			await refreshData();
		} catch (error) {
			setChannelStatus(errorText(error), 'error');
		}
	}

	discoverButton.addEventListener('click', async () => {
		const botToken = botTokenEl.value.trim();
		if (!botToken) {
			setTelegramStatus('Paste your bot token first.', 'error');
			return;
		}

		discoverButton.disabled = true;
		setTelegramStatus('Looking for recent messages to your bot…');
		try {
			const data = await api<{ chats: { chatId: string; name: string }[] }>(
				'/api/channels/telegram/discover',
				{
					method: 'POST',
					body: JSON.stringify({ botToken }),
				},
			);

			chatSelectEl.replaceChildren();
			if (!data.chats.length) {
				chatSelectEl.hidden = true;
				setTelegramStatus(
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
			setTelegramStatus('Found ' + data.chats.length + ' chat(s). Pick one and connect.', 'success');
		} catch (error) {
			setTelegramStatus(errorText(error), 'error');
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
			setTelegramStatus('');
			toast('Telegram connected');
			await refreshData();
		} catch (error) {
			setTelegramStatus(errorText(error), 'error');
		}
	});

	const twilioForm = el<HTMLFormElement>('twilio-form');
	const twilioStatusEl = el<HTMLElement>('twilio-status');

	function setTwilioStatus(message: string, kind = ''): void {
		twilioStatusEl.textContent = message || '';
		twilioStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
	}

	twilioForm.addEventListener('submit', async (event) => {
		event.preventDefault();
		const contentSid = el<HTMLInputElement>('twilio-content-sid').value.trim();
		try {
			await api('/api/channels', {
				method: 'POST',
				body: JSON.stringify({
					type: 'whatsapp_twilio',
					label: el<HTMLInputElement>('twilio-label').value,
					credentials: {
						accountSid: el<HTMLInputElement>('twilio-sid').value.trim(),
						authToken: el<HTMLInputElement>('twilio-token').value.trim(),
						from: el<HTMLInputElement>('twilio-from').value.trim(),
					},
					recipient: el<HTMLInputElement>('twilio-to').value.trim(),
					config: contentSid ? { contentSid } : {},
				}),
			});
			twilioForm.reset();
			setTwilioStatus('');
			toast('WhatsApp connected');
			await refreshData();
		} catch (error) {
			setTwilioStatus(errorText(error), 'error');
		}
	});

	const metaForm = el<HTMLFormElement>('meta-form');
	const metaStatusEl = el<HTMLElement>('meta-status');

	function setMetaStatus(message: string, kind = ''): void {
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
					label: el<HTMLInputElement>('meta-label').value,
					credentials: {
						accessToken: el<HTMLInputElement>('meta-token').value.trim(),
						phoneNumberId: el<HTMLInputElement>('meta-phone-id').value.trim(),
					},
					recipient: el<HTMLInputElement>('meta-to').value.trim(),
					config: {
						templateName: el<HTMLInputElement>('meta-template').value.trim(),
						languageCode: el<HTMLInputElement>('meta-language').value.trim(),
					},
				}),
			});
			metaForm.reset();
			setMetaStatus('');
			toast('WhatsApp connected');
			await refreshData();
		} catch (error) {
			setMetaStatus(errorText(error), 'error');
		}
	});

	// Settings and the read-only schedule summary.

	const settingsForm = el<HTMLFormElement>('settings-form');
	const timezoneEl = el<HTMLSelectElement>('timezone');
	const sendHourEl = el<HTMLSelectElement>('send-hour');
	const templateEl = el<HTMLTextAreaElement>('reminder-template');
	const templateResetEl = el<HTMLButtonElement>('template-reset');
	const timezoneHintEl = el<HTMLElement>('timezone-hint');
	const settingsStatusEl = el<HTMLElement>('settings-status');
	const scheduleSummaryEl = el<HTMLElement>('schedule-summary');
	const summaryTimezoneEl = el<HTMLElement>('summary-timezone');
	const summaryHourEl = el<HTMLElement>('summary-hour');
	const summaryTemplateEl = el<HTMLElement>('summary-template');
	const editScheduleEl = el<HTMLButtonElement>('edit-schedule');
	const scheduleCancelEl = el<HTMLButtonElement>('schedule-cancel');
	let defaultTemplate = '';
	let currentSettings: Settings = { timezone: 'UTC', sendHour: 8, template: null };

	function setSettingsStatus(message: string, kind = ''): void {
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

	function detectTimezone(): string {
		try {
			return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
		} catch {
			return '';
		}
	}

	function timezoneOptions(): string[] {
		try {
			const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
			const supported = intl.supportedValuesOf?.('timeZone');
			if (supported && supported.length) return supported;
		} catch {
			// Fall through to the curated list.
		}
		return FALLBACK_TIMEZONES;
	}

	function populateTimezones(selected: string): void {
		const detected = detectTimezone();
		const zones = new Set<string>(['UTC']);
		for (const zone of timezoneOptions()) zones.add(zone);
		if (detected) zones.add(detected);
		if (selected) zones.add(selected);

		const fragment = document.createDocumentFragment();
		for (const zone of Array.from(zones).sort((a, b) => a.localeCompare(b))) {
			const zoneOption = document.createElement('option');
			zoneOption.value = zone;
			zoneOption.textContent = zone.replace(/_/g, ' ');
			fragment.append(zoneOption);
		}
		timezoneEl.replaceChildren(fragment);
		timezoneEl.value = selected || detected || 'UTC';
	}

	function renderScheduleSummary(): void {
		const custom = currentSettings.template?.trim();
		summaryTimezoneEl.textContent = currentSettings.timezone || 'UTC';
		summaryHourEl.textContent = pad2(currentSettings.sendHour ?? 8) + ':00';
		summaryTemplateEl.textContent = custom ? custom : 'Default message';
		summaryTemplateEl.classList.toggle('is-custom', Boolean(custom));
	}

	function setScheduleEditing(editing: boolean): void {
		settingsForm.hidden = !editing;
		scheduleSummaryEl.hidden = editing;
		editScheduleEl.hidden = editing;
		if (editing) {
			timezoneEl.focus();
			return;
		}
		renderScheduleSummary();
	}

	function applySettings(settings: Settings, fallbackTemplate?: string): void {
		currentSettings = settings;
		const selected = settings.timezone || 'UTC';
		populateTimezones(selected);
		sendHourEl.value = String(settings.sendHour ?? 8);
		if (typeof fallbackTemplate === 'string') defaultTemplate = fallbackTemplate;
		templateEl.value = settings.template || '';
		templateEl.placeholder = defaultTemplate;

		const detected = detectTimezone();
		timezoneHintEl.textContent =
			detected && detected !== selected ? 'Detected in this browser: ' + detected : '';

		renderScheduleSummary();
	}

	editScheduleEl.addEventListener('click', () => setScheduleEditing(true));
	scheduleCancelEl.addEventListener('click', () => {
		applySettings(currentSettings, defaultTemplate);
		setScheduleEditing(false);
		setSettingsStatus('');
	});

	templateResetEl.addEventListener('click', () => {
		templateEl.value = '';
		templateEl.placeholder = defaultTemplate;
		setSettingsStatus('Template cleared. Save schedule to use the default message.', 'success');
	});

	settingsForm.addEventListener('submit', async (event) => {
		event.preventDefault();
		try {
			const data = await api<SettingsResponse>('/api/settings', {
				method: 'PUT',
				body: JSON.stringify({
					timezone: timezoneEl.value.trim(),
					sendHour: Number(sendHourEl.value),
					template: templateEl.value,
				}),
			});
			applySettings(data.settings, data.defaultTemplate);
			setScheduleEditing(false);
			setSettingsStatus('Schedule saved.', 'success');
			toast('Schedule saved');
			await loadStatus();
		} catch (error) {
			setSettingsStatus(errorText(error), 'error');
		}
	});

	// Live status card (only rendered when the status card is present).

	let loadStatus: (options?: { quiet?: boolean }) => Promise<void> = async () => {
		// No-op when the status card is not part of the page.
	};

	if (document.getElementById('status-dot')) {
		const statusDotEl = el<HTMLElement>('status-dot');
		const statusLabelEl = el<HTMLElement>('status-label');
		const statusNextEl = el<HTMLElement>('status-next');
		const statusLastEl = el<HTMLElement>('status-last');
		const statusHintEl = el<HTMLElement>('status-hint');

		function renderStatus(status: StatusResponse['status']): void {
			statusDotEl.className = 'status-dot ' + (status.active ? 'active' : 'inactive');
			statusLabelEl.textContent = status.active ? 'Active' : 'Inactive';
			statusNextEl.textContent = formatNextSend(status.nextSend);
			statusLastEl.textContent = formatLastSent({
				iso: status.lastSentAt,
				timezone: timezoneEl.value || currentSettings.timezone,
			});

			let hint = '';
			if (!status.hasReminders && !status.hasActiveChannel) {
				hint = 'Add a reminder and connect a channel to activate.';
			} else if (!status.hasActiveChannel) {
				hint = 'Connect a delivery channel to start sending.';
			} else if (!status.hasReminders) {
				hint = 'Add a birthday reminder to start sending.';
			}
			statusHintEl.textContent = hint;
			statusHintEl.hidden = !hint;
		}

		loadStatus = async function (options = {}): Promise<void> {
			try {
				const data = await api<StatusResponse>('/api/status', {}, options.quiet);
				renderStatus(data.status);
			} catch {
				statusLabelEl.textContent = 'Status unavailable';
			}
		};
	}

	// Account deletion.

	const deleteAccountButton = el<HTMLButtonElement>('delete-account');
	const deleteDialog = el<HTMLDialogElement>('delete-account-dialog');
	const deleteForm = el<HTMLFormElement>('delete-account-form');
	const deleteInput = el<HTMLInputElement>('delete-confirm-input');
	const deleteCancelButton = el<HTMLButtonElement>('delete-account-cancel');
	const deleteConfirmButton = el<HTMLButtonElement>('delete-account-confirm');
	const deleteStatusEl = el<HTMLElement>('delete-account-status');

	function setDeleteStatus(message: string, kind = ''): void {
		deleteStatusEl.textContent = message || '';
		deleteStatusEl.className = 'channel-status' + (kind ? ' ' + kind : '');
	}

	function resetDeleteDialog(): void {
		deleteInput.value = '';
		deleteConfirmButton.disabled = true;
		deleteConfirmButton.textContent = 'Delete account';
		deleteAccountButton.disabled = false;
		setDeleteStatus('');
	}

	function isDeleteConfirmation(): boolean {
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
			setDeleteStatus(errorText(error), 'error');
			deleteConfirmButton.disabled = false;
			deleteConfirmButton.textContent = 'Delete account';
		}
	});

	// Section highlighting in the sidebar.

	const navLinks = Array.from(
		document.querySelectorAll<HTMLAnchorElement>('.nav-link[href^="#"]'),
	);
	const navSections = navLinks
		.map((link) => document.querySelector<HTMLElement>(link.getAttribute('href') ?? ''))
		.filter((section): section is HTMLElement => section !== null);

	function setActiveLink(href: string): void {
		for (const link of navLinks) {
			link.classList.toggle('active', link.getAttribute('href') === href);
		}
	}

	// Immediate feedback when a tab is clicked.
	for (const link of navLinks) {
		link.addEventListener('click', () => {
			setActiveLink(link.getAttribute('href') ?? '');
		});
	}

	if ('IntersectionObserver' in window && navSections.length) {
		const observer = new IntersectionObserver(
			(entries) => {
				const intersecting = entries.filter(
					(entry) => entry.isIntersecting,
				);
				if (!intersecting.length) return;
				// Activate the section whose top edge is closest to the top of
				// the viewport (just below the sticky header).
				intersecting.sort(
					(a, b) =>
						a.boundingClientRect.top - b.boundingClientRect.top,
				);
				setActiveLink('#' + intersecting[0].target.id);
			},
			{ rootMargin: '0% 0% -40% 0%', threshold: 0 },
		);
		navSections.forEach((section) => observer.observe(section));
	}

	async function init(): Promise<void> {
		try {
			const [meResult, settingsResult] = await Promise.allSettled([
				api<MeResponse>('/api/me'),
				api<SettingsResponse>('/api/settings'),
			]);

			if (meResult.status === 'fulfilled') {
				const me = meResult.value;
				userLabelEl.textContent = me.user.name
					? me.user.name + ' (' + me.user.email + ')'
					: me.user.email;
			} else {
				toast(errorText(meResult.reason), true);
			}

			if (settingsResult.status === 'fulfilled') {
				try {
					applySettings(
						settingsResult.value.settings,
						settingsResult.value.defaultTemplate,
					);
				} catch (error) {
					toast(errorText(error), true);
				}
			} else {
				toast(errorText(settingsResult.reason), true);
			}

			try {
				await refreshData();
			} catch (error) {
				toast(errorText(error), true);
			}

			window.setInterval(() => {
				void loadStatus({ quiet: true });
			}, 60000);
		} finally {
			// Reveal the dashboard only after every initial request has settled,
			// even if a request failed and the user needs to see the error toast.
			initialLoading = false;
			if (loaderEl) {
				loaderEl.classList.add('is-hidden');
				loaderEl.setAttribute('aria-hidden', 'true');
			}
			updateProgress();
		}
	}

	void init();
}

if (typeof document !== 'undefined') {
	initDashboard();
}
