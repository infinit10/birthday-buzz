import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import {
	channelAad,
	decryptCredentials,
	rewrapAllChannelCredentials,
	type ChannelRow,
} from '../src/lib/channels';
import { encryptJson, decryptJson } from '../src/lib/crypto';
import { newId } from '../src/lib/db';
import { createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;
const TOKEN = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh';
const OLD_KEY = btoa('o'.repeat(32));

async function addChannel(
	userId: string,
	key: string,
	recipient = '12345',
): Promise<string> {
	const id = newId();
	const encrypted = await encryptJson(
		key,
		{ botToken: TOKEN },
		channelAad({ id, user_id: userId, type: 'telegram', recipient }),
	);
	await env.DB.prepare(
		`INSERT INTO channels
		 (id, user_id, type, label, recipient, credentials_enc, status)
		 VALUES (?, ?, 'telegram', 'Telegram', ?, ?, 'active')`,
	)
		.bind(id, userId, recipient, encrypted)
		.run();
	return id;
}

async function getChannel(id: string): Promise<ChannelRow> {
	const row = await env.DB.prepare('SELECT * FROM channels WHERE id = ?')
		.bind(id)
		.first<ChannelRow>();
	if (!row) throw new Error('channel not found');
	return row;
}

describe('key rotation', () => {
	it('lazily rewraps a row decrypted with the previous key', async () => {
		const user = await createUser('rotate-lazy@example.com');
		const channelId = await addChannel(user.id, OLD_KEY);
		const before = await getChannel(channelId);

		const rotationEnv = {
			...testEnv,
			ENCRYPTION_KEY_PREVIOUS: OLD_KEY,
		} as Env;

		const credentials = await decryptCredentials(rotationEnv, before);
		expect(credentials.botToken).toBe(TOKEN);

		const after = await getChannel(channelId);
		expect(after.credentials_enc).not.toBe(before.credentials_enc);

		const aad = channelAad(after);
		expect(
			await decryptJson<{ botToken: string }>(
				testEnv.ENCRYPTION_KEY,
				after.credentials_enc,
				aad,
			),
		).toEqual({ botToken: TOKEN });
		await expect(
			decryptJson(OLD_KEY, after.credentials_enc, aad),
		).rejects.toThrow();
	});

	it('does not rewrite rows that already use the current key', async () => {
		const user = await createUser('rotate-current@example.com');
		const channelId = await addChannel(user.id, testEnv.ENCRYPTION_KEY);
		const before = await getChannel(channelId);

		const rotationEnv = {
			...testEnv,
			ENCRYPTION_KEY_PREVIOUS: OLD_KEY,
		} as Env;
		await decryptCredentials(rotationEnv, before);

		const after = await getChannel(channelId);
		expect(after.credentials_enc).toBe(before.credentials_enc);
	});

	it('rewraps all old rows through the admin endpoint', async () => {
		const first = await createUser('rotate-admin-a@example.com');
		const second = await createUser('rotate-admin-b@example.com');
		const oldChannel = await addChannel(first.id, OLD_KEY, '111');
		const currentChannel = await addChannel(second.id, testEnv.ENCRYPTION_KEY, '222');
		const currentBefore = await getChannel(currentChannel);

		const adminEnv = {
			...testEnv,
			ENCRYPTION_KEY_PREVIOUS: OLD_KEY,
			ADMIN_TOKEN: 'admin-test-token',
		} as Env;

		const response = await worker.fetch(
			testRequest('/api/admin/rewrap-credentials', undefined, {
				method: 'POST',
				headers: { authorization: 'Bearer admin-test-token' },
			}),
			adminEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			ok: true,
			total: 2,
			rewrapped: 1,
			failed: 0,
		});

		const oldAfter = await getChannel(oldChannel);
		expect(
			await decryptJson<{ botToken: string }>(
				testEnv.ENCRYPTION_KEY,
				oldAfter.credentials_enc,
				channelAad(oldAfter),
			),
		).toEqual({ botToken: TOKEN });

		const currentAfter = await getChannel(currentChannel);
		expect(currentAfter.credentials_enc).toBe(currentBefore.credentials_enc);

		const secondRun = await rewrapAllChannelCredentials(adminEnv);
		expect(secondRun).toEqual({ total: 2, rewrapped: 0, failed: 0 });
	});

	it('counts rows it cannot rotate when no previous key is configured', async () => {
		const user = await createUser('rotate-missing@example.com');
		await addChannel(user.id, OLD_KEY);

		const summary = await rewrapAllChannelCredentials(testEnv);
		expect(summary).toEqual({ total: 1, rewrapped: 0, failed: 1 });
	});

	it('protects the admin endpoint', async () => {
		const disabled = await worker.fetch(
			testRequest('/api/admin/rewrap-credentials', undefined, { method: 'POST' }),
			testEnv,
			createExecutionContext(),
		);
		expect(disabled.status).toBe(404);

		const adminEnv = { ...testEnv, ADMIN_TOKEN: 'admin-test-token' } as Env;

		const unauthorized = await worker.fetch(
			testRequest('/api/admin/rewrap-credentials', undefined, { method: 'POST' }),
			adminEnv,
			createExecutionContext(),
		);
		expect(unauthorized.status).toBe(401);

		const wrongMethod = await worker.fetch(
			testRequest('/api/admin/rewrap-credentials', undefined, {
				headers: { authorization: 'Bearer admin-test-token' },
			}),
			adminEnv,
			createExecutionContext(),
		);
		expect(wrongMethod.status).toBe(405);
	});
});
