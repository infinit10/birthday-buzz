import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Env from '../src/interfaces/env.interface';
import { encryptCredentials } from '../src/lib/channels';
import { newId } from '../src/lib/db';
import { sendScheduledReminders } from '../src/lib/scheduler';

const testEnv = env as unknown as Env;
const TOKEN = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh';
const NOW = new Date('2026-12-10T08:00:00Z');

async function resetDatabase(): Promise<void> {
	await env.DB.prepare('DELETE FROM deliveries').run();
	await env.DB.prepare('DELETE FROM channels').run();
	await env.DB.prepare('DELETE FROM reminders').run();
	await env.DB.prepare('DELETE FROM sessions').run();
	await env.DB.prepare('DELETE FROM users').run();
}

async function addUser(
	email: string,
	options: { timezone?: string; sendHour?: number } = {},
): Promise<string> {
	const id = newId();
	await env.DB.prepare(
		'INSERT INTO users (id, email, timezone, send_hour) VALUES (?, ?, ?, ?)',
	)
		.bind(id, email, options.timezone ?? 'UTC', options.sendHour ?? 8)
		.run();
	return id;
}

async function addReminder(userId: string, name: string, month: number, day: number): Promise<string> {
	const id = newId();
	await env.DB.prepare(
		`INSERT INTO reminders (id, user_id, name, birth_month, birth_day)
		 VALUES (?, ?, ?, ?, ?)`,
	)
		.bind(id, userId, name, month, day)
		.run();
	return id;
}

async function addChannel(userId: string, status = 'active'): Promise<string> {
	const id = newId();
	const encrypted = await encryptCredentials(
		testEnv,
		{ botToken: TOKEN },
		{ id, user_id: userId, type: 'telegram', recipient: '12345' },
	);
	await env.DB.prepare(
		`INSERT INTO channels
		 (id, user_id, type, label, recipient, credentials_enc, status)
		 VALUES (?, ?, 'telegram', 'Telegram', '12345', ?, ?)`,
	)
		.bind(id, userId, encrypted, status)
		.run();
	return id;
}

function stubSend(result: unknown = { ok: true, result: { message_id: 1 } }, status = 200) {
	const mock = vi.fn(async () => Response.json(result, { status }));
	vi.stubGlobal('fetch', mock);
	return mock;
}

beforeEach(resetDatabase);
afterEach(() => {
	vi.unstubAllGlobals();
});

describe('multi-tenant scheduler', () => {
	it('sends a reminder when the user local hour matches', async () => {
		const userId = await addUser('scheduler@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(userId, 'Ada', 12, 10);
		await addChannel(userId);
		const sendMock = stubSend();

		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary).toEqual({ usersProcessed: 1, sent: 1, failed: 0, skipped: 0 });
		expect(sendMock).toHaveBeenCalledTimes(1);

		const delivery = await env.DB.prepare('SELECT status, provider_message_id FROM deliveries')
			.first<{ status: string; provider_message_id: string | null }>();
		expect(delivery?.status).toBe('sent');
		expect(delivery?.provider_message_id).toBe('1');
	});

	it('does not send twice for the same reminder/channel/day', async () => {
		const userId = await addUser('dedupe@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(userId, 'Grace', 12, 10);
		await addChannel(userId);
		stubSend();

		await sendScheduledReminders(testEnv, NOW);
		const second = await sendScheduledReminders(testEnv, NOW);

		expect(second.sent).toBe(0);
		expect(second.skipped).toBe(1);
	});

	it('retries transient failures on a later run, up to three attempts', async () => {
		const userId = await addUser('retry@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(userId, 'Retry', 12, 10);
		await addChannel(userId);

		let calls = 0;
		const sendMock = vi.fn(async () => {
			calls += 1;
			if (calls === 1) {
				return Response.json({ ok: false, description: 'Too Many Requests' }, { status: 429 });
			}
			return Response.json({ ok: true, result: { message_id: 42 } });
		});
		vi.stubGlobal('fetch', sendMock);

		const first = await sendScheduledReminders(testEnv, NOW);
		expect(first).toEqual({ usersProcessed: 1, sent: 0, failed: 1, skipped: 0 });

		const later = new Date('2026-12-10T08:15:00Z');
		const second = await sendScheduledReminders(testEnv, later);
		expect(second).toEqual({ usersProcessed: 1, sent: 1, failed: 0, skipped: 0 });

		const delivery = await env.DB.prepare(
			'SELECT status, attempts, provider_message_id FROM deliveries',
		).first<{ status: string; attempts: number; provider_message_id: string | null }>();
		expect(delivery).toMatchObject({
			status: 'sent',
			attempts: 2,
			provider_message_id: '42',
		});

		const third = await sendScheduledReminders(testEnv, new Date('2026-12-10T08:30:00Z'));
		expect(third.sent).toBe(0);
		expect(third.skipped).toBe(1);
	});

	it('skips users until their local send hour has arrived', async () => {
		const userId = await addUser('wrong-hour@example.com', { timezone: 'UTC', sendHour: 9 });
		await addReminder(userId, 'Alan', 12, 10);
		await addChannel(userId);
		const sendMock = stubSend();

		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary.usersProcessed).toBe(0);
		expect(sendMock).not.toHaveBeenCalled();
	});

	it('does not send after the configured local send hour has passed', async () => {
		const userId = await addUser('late@example.com', { timezone: 'UTC', sendHour: 7 });
		await addReminder(userId, 'Late', 12, 10);
		await addChannel(userId);
		const sendMock = stubSend();

		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary.usersProcessed).toBe(0);
		expect(summary.sent).toBe(0);
		expect(sendMock).not.toHaveBeenCalled();
	});

	it('sends at 08:00 Asia/Calcutta but not at 22:30 the same day', async () => {
		const userId = await addUser('ist@example.com', {
			timezone: 'Asia/Calcutta',
			sendHour: 8,
		});
		await addReminder(userId, 'IST Friend', 12, 17);
		await addChannel(userId);
		const sendMock = stubSend();

		// 17:00Z is 22:30 IST on Dec 17 — far outside the configured hour.
		const late = await sendScheduledReminders(testEnv, new Date('2026-12-17T17:00:00Z'));
		expect(late.sent).toBe(0);
		expect(sendMock).not.toHaveBeenCalled();

		// 02:30Z is exactly 08:00 IST on Dec 17.
		const onTime = await sendScheduledReminders(testEnv, new Date('2026-12-17T02:30:00Z'));
		expect(onTime).toEqual({ usersProcessed: 1, sent: 1, failed: 0, skipped: 0 });
		expect(sendMock).toHaveBeenCalledTimes(1);
	});

	it('uses each user timezone to match the local date', async () => {
		const kolkata = await addUser('kolkata@example.com', {
			timezone: 'Asia/Kolkata',
			sendHour: 13,
		});
		const utc = await addUser('utc@example.com', { timezone: 'UTC', sendHour: 8 });

		// 08:00Z is 13:30 in Kolkata, so both users are due.
		await addReminder(kolkata, 'Kolkata Friend', 12, 10);
		await addReminder(utc, 'UTC Friend', 12, 10);
		await addChannel(kolkata);
		await addChannel(utc);
		const sendMock = stubSend();

		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary).toEqual({ usersProcessed: 2, sent: 2, failed: 0, skipped: 0 });
		expect(sendMock).toHaveBeenCalledTimes(2);
	});

	it('records failures and marks revoked credentials as invalid', async () => {
		const userId = await addUser('failure@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(userId, 'Blocked', 12, 10);
		const channelId = await addChannel(userId);
		stubSend({ ok: false, description: 'bot was blocked by the user' }, 403);

		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary).toEqual({ usersProcessed: 1, sent: 0, failed: 1, skipped: 0 });
		const delivery = await env.DB.prepare('SELECT status, error FROM deliveries')
			.first<{ status: string; error: string }>();
		expect(delivery?.status).toBe('failed');
		expect(delivery?.error).toContain('blocked');

		const channel = await env.DB.prepare('SELECT status, last_error FROM channels WHERE id = ?')
			.bind(channelId)
			.first<{ status: string; last_error: string | null }>();
		expect(channel?.status).toBe('invalid');
		expect(channel?.last_error).toContain('blocked');
	});

	it('ignores inactive channels and reminders on other days', async () => {
		const noChannel = await addUser('no-channel@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(noChannel, 'Nobody', 12, 10);
		await addChannel(noChannel, 'invalid');

		const otherDay = await addUser('other-day@example.com', { timezone: 'UTC', sendHour: 8 });
		await addReminder(otherDay, 'Other Day', 12, 11);
		await addChannel(otherDay);

		const sendMock = stubSend();
		const summary = await sendScheduledReminders(testEnv, NOW);

		expect(summary).toEqual({ usersProcessed: 1, sent: 0, failed: 0, skipped: 0 });
		expect(sendMock).not.toHaveBeenCalled();
	});
});
