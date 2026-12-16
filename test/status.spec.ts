import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { newId } from '../src/lib/db';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

async function statusFor(cookie: string) {
	const response = await worker.fetch(
		testRequest('/api/status', cookie),
		testEnv,
		createExecutionContext(),
	);
	expect(response.status).toBe(200);
	return (await response.json()) as {
		status: {
			active: boolean;
			hasReminders: boolean;
			hasActiveChannel: boolean;
			lastSentAt: string | null;
			nextSend: { date: string; hour: number; name: string } | null;
		};
	};
}

describe('dashboard status API', () => {
	it('requires a session', async () => {
		const response = await worker.fetch(
			testRequest('/api/status'),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(401);
	});

	it('reports inactive until a reminder and active channel exist', async () => {
		const user = await createUser('status@example.com');
		const cookie = await createSessionCookie(user.id);

		const initial = await statusFor(cookie);
		expect(initial.status).toMatchObject({
			active: false,
			hasReminders: false,
			hasActiveChannel: false,
			lastSentAt: null,
			nextSend: null,
		});

		await env.DB.prepare(
			`INSERT INTO reminders (id, user_id, name, birth_month, birth_day)
			 VALUES (?, ?, 'Ada Lovelace', 12, 10)`,
		)
			.bind(newId(), user.id)
			.run();
		await env.DB.prepare(
			`INSERT INTO channels (id, user_id, type, label, recipient, status)
			 VALUES (?, ?, 'telegram', 'Telegram', '12345', 'active')`,
		)
			.bind(newId(), user.id)
			.run();

		const active = await statusFor(cookie);
		expect(active.status.active).toBe(true);
		expect(active.status.hasReminders).toBe(true);
		expect(active.status.hasActiveChannel).toBe(true);
		expect(active.status.nextSend?.name).toBe('Ada Lovelace');
		expect(active.status.nextSend?.hour).toBe(8);
	});
});
