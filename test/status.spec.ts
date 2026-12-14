import { createExecutionContext, env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { newId } from '../src/lib/db';
import { getDashboardStatus } from '../src/services/status';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

async function resetDatabase(): Promise<void> {
	await env.DB.prepare('DELETE FROM deliveries').run();
	await env.DB.prepare('DELETE FROM channels').run();
	await env.DB.prepare('DELETE FROM reminders').run();
	await env.DB.prepare('DELETE FROM sessions').run();
	await env.DB.prepare('DELETE FROM users').run();
}

async function addUser(
	options: { timezone?: string; sendHour?: number } = {},
): Promise<{ id: string; email: string; timezone: string; send_hour: number }> {
	const id = newId();
	const email = `${id}@example.com`;
	const timezone = options.timezone ?? 'UTC';
	const sendHour = options.sendHour ?? 8;
	await env.DB.prepare(
		'INSERT INTO users (id, email, timezone, send_hour) VALUES (?, ?, ?, ?)',
	)
		.bind(id, email, timezone, sendHour)
		.run();
	return { id, email, timezone, send_hour: sendHour };
}

async function addReminder(
	userId: string,
	name: string,
	month: number,
	day: number,
): Promise<void> {
	await env.DB.prepare(
		`INSERT INTO reminders (id, user_id, name, birth_month, birth_day)
		 VALUES (?, ?, ?, ?, ?)`,
	)
		.bind(newId(), userId, name, month, day)
		.run();
}

async function addChannel(userId: string, status = 'active'): Promise<void> {
	await env.DB.prepare(
		`INSERT INTO channels (id, user_id, type, label, recipient, status)
		 VALUES (?, ?, 'telegram', 'Telegram', ?, ?)`,
	)
		.bind(newId(), userId, '12345', status)
		.run();
}

async function addDelivery(userId: string, sentAt: string): Promise<void> {
	await env.DB.prepare(
		`INSERT INTO deliveries (id, user_id, local_date, status, sent_at)
		 VALUES (?, ?, ?, 'sent', ?)`,
	)
		.bind(newId(), userId, sentAt.slice(0, 10), sentAt)
		.run();
}

beforeEach(resetDatabase);
afterEach(() => {
	// nothing global to reset
});

describe('dashboard status', () => {
	it('is inactive when there are no reminders or channels', async () => {
		const user = await addUser();

		const status = await getDashboardStatus(
			testEnv,
			user as never,
			new Date('2026-12-09T09:00:00Z'),
		);

		expect(status).toEqual({
			active: false,
			hasReminders: false,
			hasActiveChannel: false,
			lastSentAt: null,
			nextSend: null,
		});
	});

	it('is active with a reminder, an active channel and a delivery', async () => {
		const user = await addUser({ timezone: 'UTC', sendHour: 8 });
		await addReminder(user.id, 'Ada', 12, 10);
		await addReminder(user.id, 'Grace', 12, 12);
		await addChannel(user.id);
		await addDelivery(user.id, '2026-12-08T08:00:01.000Z');

		const status = await getDashboardStatus(
			testEnv,
			user as never,
			new Date('2026-12-09T09:00:00Z'),
		);

		expect(status).toMatchObject({
			active: true,
			hasReminders: true,
			hasActiveChannel: true,
			lastSentAt: '2026-12-08T08:00:01.000Z',
			nextSend: { date: '2026-12-10', hour: 8, name: 'Ada' },
		});
	});

	it('rolls to next year after the send hour has passed', async () => {
		const user = await addUser({ timezone: 'UTC', sendHour: 8 });
		await addReminder(user.id, 'Ada', 12, 10);
		await addChannel(user.id);

		const status = await getDashboardStatus(
			testEnv,
			user as never,
			new Date('2026-12-10T09:00:00Z'),
		);

		expect(status.nextSend).toEqual({ date: '2027-12-10', hour: 8, name: 'Ada' });
	});

	it('finds the next leap day when needed', async () => {
		const user = await addUser({ timezone: 'UTC', sendHour: 8 });
		await addReminder(user.id, 'Leap', 2, 29);
		await addChannel(user.id);

		const status = await getDashboardStatus(
			testEnv,
			user as never,
			new Date('2025-03-01T12:00:00Z'),
		);

		expect(status.nextSend).toEqual({ date: '2028-02-29', hour: 8, name: 'Leap' });
	});

	it('requires both a reminder and an active channel to be active', async () => {
		const user = await addUser();
		await addReminder(user.id, 'Ada', 12, 10);
		await addChannel(user.id, 'invalid');

		const status = await getDashboardStatus(testEnv, user as never, new Date());
		expect(status.active).toBe(false);
		expect(status.hasActiveChannel).toBe(false);
	});

	it('serves the status over the API', async () => {
		const user = await createUser('status-api@example.com');
		const cookie = await createSessionCookie(user.id);

		const unauthorized = await worker.fetch(
			testRequest('/api/status'),
			testEnv,
			createExecutionContext(),
		);
		expect(unauthorized.status).toBe(401);

		const response = await worker.fetch(
			testRequest('/api/status', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(200);
		const body = (await response.json()) as { status: Record<string, unknown> };
		expect(body.status).toMatchObject({
			active: false,
			hasReminders: false,
			hasActiveChannel: false,
			lastSentAt: null,
		});
	});
});
