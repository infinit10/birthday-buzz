import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

describe('settings API', () => {
	it('returns and updates the timezone and send hour', async () => {
		const user = await createUser('settings@example.com');
		const cookie = await createSessionCookie(user.id);

		const initial = await worker.fetch(
			testRequest('/api/settings', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(initial.status).toBe(200);
		expect(await initial.json()).toEqual({
			settings: { timezone: 'UTC', sendHour: 8 },
		});

		const updated = await worker.fetch(
			testRequest('/api/settings', cookie, {
				method: 'PUT',
				body: JSON.stringify({ timezone: 'Asia/Kolkata', sendHour: 21 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(updated.status).toBe(200);
		expect(await updated.json()).toEqual({
			settings: { timezone: 'Asia/Kolkata', sendHour: 21 },
		});

		const row = await env.DB.prepare('SELECT timezone, send_hour FROM users WHERE id = ?')
			.bind(user.id)
			.first<{ timezone: string; send_hour: number }>();
		expect(row).toEqual({ timezone: 'Asia/Kolkata', send_hour: 21 });
	});

	it('rejects invalid timezones and hours', async () => {
		const user = await createUser('bad-settings@example.com');
		const cookie = await createSessionCookie(user.id);

		const badTimezone = await worker.fetch(
			testRequest('/api/settings', cookie, {
				method: 'PUT',
				body: JSON.stringify({ timezone: 'Not/AZone', sendHour: 8 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(badTimezone.status).toBe(400);

		const badHour = await worker.fetch(
			testRequest('/api/settings', cookie, {
				method: 'PUT',
				body: JSON.stringify({ timezone: 'UTC', sendHour: 24 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(badHour.status).toBe(400);
	});
});
