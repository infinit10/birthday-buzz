import { createExecutionContext, env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { decryptJson } from '../src/lib/crypto';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;
const TOKEN = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh';

function stubTelegram(handlers: {
	getMe?: unknown;
	getUpdates?: unknown;
	sendMessage?: unknown;
}) {
	const mock = vi.fn(async (input: RequestInfo | URL) => {
		const url = String(input);
		if (url.includes('/getMe')) return Response.json(handlers.getMe ?? { ok: true, result: {} });
		if (url.includes('/getUpdates')) return Response.json(handlers.getUpdates ?? { ok: true, result: [] });
		if (url.includes('/sendMessage')) {
			return Response.json(handlers.sendMessage ?? { ok: true, result: { message_id: 1 } });
		}
		throw new Error(`Unexpected fetch: ${url}`);
	});
	vi.stubGlobal('fetch', mock);
	return mock;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('channel API', () => {
	it('connects a Telegram bot and encrypts the token', async () => {
		stubTelegram({ getMe: { ok: true, result: { username: 'my_bot' } } });
		const user = await createUser('channels@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/channels', cookie, {
				method: 'POST',
				body: JSON.stringify({
					type: 'telegram',
					label: 'My bot',
					credentials: { botToken: TOKEN },
					recipient: '123456',
				}),
			}),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(201);
		const body = (await response.json()) as {
			channel: { id: string; label: string; status: string };
		};
		expect(body.channel).toMatchObject({ label: 'My bot', status: 'active' });
		expect(JSON.stringify(body)).not.toContain(TOKEN);

		const row = await env.DB.prepare(
			'SELECT credentials_enc FROM channels WHERE id = ?',
		)
			.bind(body.channel.id)
			.first<{ credentials_enc: string }>();
		expect(row?.credentials_enc).not.toContain(TOKEN);

		const decrypted = await decryptJson<{ botToken: string }>(
			env.ENCRYPTION_KEY,
			row!.credentials_enc,
		);
		expect(decrypted.botToken).toBe(TOKEN);
	});

	it('rejects an invalid bot token', async () => {
		stubTelegram({ getMe: { ok: false, description: 'Unauthorized' } });
		const user = await createUser('bad-token@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/channels', cookie, {
				method: 'POST',
				body: JSON.stringify({
					type: 'telegram',
					credentials: { botToken: TOKEN },
					recipient: '123456',
				}),
			}),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(400);
		const count = await env.DB.prepare(
			'SELECT COUNT(*) AS count FROM channels WHERE user_id = ?',
		)
			.bind(user.id)
			.first<{ count: number }>();
		expect(count?.count).toBe(0);
	});

	it('discovers chat IDs and rejects duplicates', async () => {
		const user = await createUser('discover@example.com');
		const cookie = await createSessionCookie(user.id);

		stubTelegram({
			getMe: { ok: true, result: { username: 'my_bot' } },
			getUpdates: {
				ok: true,
				result: [
					{ message: { chat: { id: 555, type: 'private', first_name: 'Ada' } } },
				],
			},
		});

		const discover = await worker.fetch(
			testRequest('/api/channels/telegram/discover', cookie, {
				method: 'POST',
				body: JSON.stringify({ botToken: TOKEN }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(discover.status).toBe(200);
		expect(await discover.json()).toEqual({
			chats: [{ chatId: '555', name: 'Ada', type: 'private' }],
		});

		const create = () =>
			worker.fetch(
				testRequest('/api/channels', cookie, {
					method: 'POST',
					body: JSON.stringify({
						type: 'telegram',
						credentials: { botToken: TOKEN },
						recipient: '555',
					}),
				}),
				testEnv,
				createExecutionContext(),
			);

		expect((await create()).status).toBe(201);
		expect((await create()).status).toBe(409);
	});

	it('sends a test message and isolates channels between tenants', async () => {
		const sendMock = stubTelegram({
			getMe: { ok: true, result: { username: 'my_bot' } },
			sendMessage: { ok: true, result: { message_id: 9 } },
		});
		const alice = await createUser('chan-alice@example.com');
		const bob = await createUser('chan-bob@example.com');
		const aliceCookie = await createSessionCookie(alice.id);
		const bobCookie = await createSessionCookie(bob.id);

		const created = await worker.fetch(
			testRequest('/api/channels', aliceCookie, {
				method: 'POST',
				body: JSON.stringify({
					type: 'telegram',
					credentials: { botToken: TOKEN },
					recipient: '999',
				}),
			}),
			testEnv,
			createExecutionContext(),
		);
		const channel = ((await created.json()) as { channel: { id: string } }).channel;

		const bobTest = await worker.fetch(
			testRequest(`/api/channels/${channel.id}/test`, bobCookie, {
				method: 'POST',
				body: '{}',
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(bobTest.status).toBe(404);

		const bobDelete = await worker.fetch(
			testRequest(`/api/channels/${channel.id}`, bobCookie, { method: 'DELETE' }),
			testEnv,
			createExecutionContext(),
		);
		expect(bobDelete.status).toBe(404);

		const aliceTest = await worker.fetch(
			testRequest(`/api/channels/${channel.id}/test`, aliceCookie, {
				method: 'POST',
				body: '{}',
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(aliceTest.status).toBe(200);
		expect(await aliceTest.json()).toEqual({ ok: true });

		expect(sendMock).toHaveBeenCalled();
		const row = await env.DB.prepare(
			'SELECT status, last_error FROM channels WHERE id = ?',
		)
			.bind(channel.id)
			.first<{ status: string; last_error: string | null }>();
		expect(row?.status).toBe('active');
		expect(row?.last_error).toBeNull();
	});
});
