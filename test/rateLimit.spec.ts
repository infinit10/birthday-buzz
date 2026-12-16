import { createExecutionContext, env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { encryptCredentials } from '../src/lib/channels';
import { newId } from '../src/lib/db';
import { checkRateLimit } from '../src/lib/rateLimit';
import { logEvent } from '../src/lib/log';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;
const TOKEN = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('rate limiting', () => {
	it('allows requests up to the limit and resets the window', async () => {
		const now = new Date('2026-12-10T08:00:00Z');

		expect((await checkRateLimit(testEnv, 'test:user-1', 2, 600, now)).allowed).toBe(true);
		expect((await checkRateLimit(testEnv, 'test:user-1', 2, 600, now)).allowed).toBe(true);
		expect((await checkRateLimit(testEnv, 'test:user-1', 2, 600, now)).allowed).toBe(false);

		const later = new Date('2026-12-10T08:20:00Z');
		expect((await checkRateLimit(testEnv, 'test:user-1', 2, 600, later)).allowed).toBe(true);
	});

	it('returns 429 after too many test sends', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Response.json({ ok: true, result: { message_id: 1 } })),
		);

		const user = await createUser('ratelimit@example.com');
		const cookie = await createSessionCookie(user.id);
		const channelId = newId();
		const encrypted = await encryptCredentials(
			testEnv,
			{ botToken: TOKEN },
			{ id: channelId, user_id: user.id, type: 'telegram', recipient: '12345' },
		);
		await env.DB.prepare(
			`INSERT INTO channels
			 (id, user_id, type, label, recipient, credentials_enc, status)
			 VALUES (?, ?, 'telegram', 'Telegram', '12345', ?, 'active')`,
		)
			.bind(channelId, user.id, encrypted)
			.run();

		const send = () =>
			worker.fetch(
				testRequest(`/api/channels/${channelId}/test`, cookie, {
					method: 'POST',
					body: '{}',
				}),
				testEnv,
				createExecutionContext(),
			);

		for (let i = 0; i < 5; i += 1) {
			expect((await send()).status).toBe(200);
		}

		const blocked = await send();
		expect(blocked.status).toBe(429);
		expect(await blocked.json()).toMatchObject({ error: expect.stringContaining('Too many') });
	});
});

describe('structured logging', () => {
	it('redacts secrets and truncates long values', () => {
		const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
		logEvent('info', 'test_event', {
			userId: 'u1',
			botToken: 'super-secret',
			nested: { authorization: 'Bearer abc', note: 'x'.repeat(600) },
		});

		const line = String(spy.mock.calls[0][0]);
		expect(line).toContain('test_event');
		expect(line).not.toContain('super-secret');
		expect(line).not.toContain('Bearer abc');
		expect(line).toContain('[redacted]');
	});
});
