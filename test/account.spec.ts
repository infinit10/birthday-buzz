import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { encryptCredentials } from '../src/lib/channels';
import { newId } from '../src/lib/db';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

describe('account API', () => {
	it('exports reminders, channels and deliveries without credentials', async () => {
		const user = await createUser('export@example.com');
		const cookie = await createSessionCookie(user.id);

		const reminderId = newId();
		await env.DB.prepare(
			`INSERT INTO reminders (id, user_id, name, birth_month, birth_day, notes)
			 VALUES (?, ?, 'Ada', 12, 10, 'Loves cake')`,
		)
			.bind(reminderId, user.id)
			.run();

		const channelId = newId();
		const encrypted = await encryptCredentials(
			testEnv,
			{ botToken: 'secret-token' },
			{ id: channelId, user_id: user.id, type: 'telegram', recipient: '12345' },
		);
		await env.DB.prepare(
			`INSERT INTO channels
			 (id, user_id, type, label, recipient, credentials_enc, status)
			 VALUES (?, ?, 'telegram', 'My bot', '12345', ?, 'active')`,
		)
			.bind(channelId, user.id, encrypted)
			.run();

		await env.DB.prepare(
			`INSERT INTO deliveries
			 (id, user_id, reminder_id, channel_id, local_date, status)
			 VALUES (?, ?, ?, ?, '2026-12-10', 'sent')`,
		)
			.bind(newId(), user.id, reminderId, channelId)
			.run();

		const response = await worker.fetch(
			testRequest('/api/account/export', cookie),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('content-disposition')).toContain('birthdaybuzz-export.json');

		const body = (await response.json()) as {
			user: { email: string };
			reminders: Array<{ name: string }>;
			channels: Array<Record<string, unknown>>;
			deliveries: Array<{ status: string }>;
		};
		expect(body.user.email).toBe('export@example.com');
		expect(body.reminders[0].name).toBe('Ada');
		expect(body.channels[0]).not.toHaveProperty('credentials_enc');
		expect(body.deliveries[0].status).toBe('sent');
		expect(JSON.stringify(body)).not.toContain('secret-token');
	});

	it('deletes the account and all owned data', async () => {
		const user = await createUser('delete@example.com');
		const other = await createUser('keep@example.com');
		const cookie = await createSessionCookie(user.id);

		const reminderId = newId();
		const channelId = newId();
		await env.DB.prepare(
			"INSERT INTO reminders (id, user_id, name, birth_month, birth_day) VALUES (?, ?, 'Ada', 12, 10)",
		)
			.bind(reminderId, user.id)
			.run();
		await env.DB.prepare(
			`INSERT INTO channels (id, user_id, type, label, recipient)
			 VALUES (?, ?, 'telegram', 'Telegram', '12345')`,
		)
			.bind(channelId, user.id)
			.run();
		await env.DB.prepare(
			`INSERT INTO deliveries (id, user_id, reminder_id, channel_id, local_date, status)
			 VALUES (?, ?, ?, ?, '2026-12-10', 'sent')`,
		)
			.bind(newId(), user.id, reminderId, channelId)
			.run();
		await env.DB.prepare(
			"INSERT INTO reminders (id, user_id, name, birth_month, birth_day) VALUES (?, ?, 'Grace', 1, 2)",
		)
			.bind(newId(), other.id)
			.run();

		const response = await worker.fetch(
			testRequest('/api/account', cookie, { method: 'DELETE' }),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('set-cookie')).toContain('bb_session=');
		expect(response.headers.get('set-cookie')).toContain('Max-Age=0');

		const counts = await Promise.all([
			env.DB.prepare('SELECT COUNT(*) AS count FROM users WHERE id = ?').bind(user.id).first<{ count: number }>(),
			env.DB.prepare('SELECT COUNT(*) AS count FROM reminders WHERE user_id = ?')
				.bind(user.id)
				.first<{ count: number }>(),
			env.DB.prepare('SELECT COUNT(*) AS count FROM channels WHERE user_id = ?')
				.bind(user.id)
				.first<{ count: number }>(),
			env.DB.prepare('SELECT COUNT(*) AS count FROM deliveries WHERE user_id = ?')
				.bind(user.id)
				.first<{ count: number }>(),
			env.DB.prepare('SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?')
				.bind(user.id)
				.first<{ count: number }>(),
		]);
		for (const count of counts) expect(count?.count).toBe(0);

		const otherReminder = await env.DB.prepare(
			'SELECT COUNT(*) AS count FROM reminders WHERE user_id = ?',
		)
			.bind(other.id)
			.first<{ count: number }>();
		expect(otherReminder?.count).toBe(1);

		const signedOut = await worker.fetch(
			testRequest('/api/me', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(signedOut.status).toBe(401);
	});

	it('rejects unauthenticated requests and cross-origin deletes', async () => {
		const user = await createUser('protected@example.com');
		const cookie = await createSessionCookie(user.id);

		const anonymous = await worker.fetch(
			testRequest('/api/account', undefined, { method: 'DELETE' }),
			testEnv,
			createExecutionContext(),
		);
		expect(anonymous.status).toBe(401);

		const crossOrigin = await worker.fetch(
			testRequest('/api/account', cookie, {
				method: 'DELETE',
				headers: { origin: 'https://evil.example.com' },
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(crossOrigin.status).toBe(403);

		const stillThere = await env.DB.prepare('SELECT COUNT(*) AS count FROM users WHERE id = ?')
			.bind(user.id)
			.first<{ count: number }>();
		expect(stillThere?.count).toBe(1);
	});
});
