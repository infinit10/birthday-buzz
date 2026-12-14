import { afterEach, describe, expect, it, vi } from 'vitest';
import { discoverTelegramChats, telegramProvider } from '../src/providers/telegram';

const TOKEN = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh';

function mockTelegram(payload: unknown, status = 200) {
	const fetchMock = vi.fn<typeof fetch>(async () =>
		new Response(JSON.stringify(payload), {
			status,
			headers: { 'content-type': 'application/json' },
		}),
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('telegram provider', () => {
	it('rejects malformed tokens without calling the API', async () => {
		const fetchMock = mockTelegram({ ok: false });
		const result = await telegramProvider.validate({ botToken: 'bad' });
		expect(result.ok).toBe(false);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('validates a token through getMe', async () => {
		const fetchMock = mockTelegram({ ok: true, result: { username: 'bb_bot' } });
		const result = await telegramProvider.validate({ botToken: TOKEN });
		expect(result.ok).toBe(true);
		expect(result.metadata?.username).toBe('bb_bot');
		expect(String(fetchMock.mock.calls[0][0])).toContain('/getMe');
	});

	it('sends a message', async () => {
		const fetchMock = mockTelegram({ ok: true, result: { message_id: 42 } });
		const result = await telegramProvider.send({
			credentials: { botToken: TOKEN },
			recipient: '12345',
			message: { text: 'hello' },
		});
		expect(result).toEqual({ success: true, providerMessageId: '42' });

		const [, init] = fetchMock.mock.calls[0];
		expect(JSON.parse(String(init?.body))).toMatchObject({
			chat_id: '12345',
			text: 'hello',
		});
	});

	it('marks 403 failures as non-retryable and 429 as retryable', async () => {
		mockTelegram({ ok: false, description: 'bot was blocked by the user' }, 403);
		const blocked = await telegramProvider.send({
			credentials: { botToken: TOKEN },
			recipient: '1',
			message: { text: 'hi' },
		});
		expect(blocked.retryable).toBe(false);

		mockTelegram({ ok: false, description: 'Too Many Requests', parameters: { retry_after: 5 } }, 429);
		const throttled = await telegramProvider.send({
			credentials: { botToken: TOKEN },
			recipient: '1',
			message: { text: 'hi' },
		});
		expect(throttled.retryable).toBe(true);
	});

	it('discovers chat IDs from recent updates', async () => {
		mockTelegram({
			ok: true,
			result: [
				{ message: { chat: { id: 111, type: 'private', first_name: 'Ada' } } },
				{ message: { chat: { id: 111, type: 'private', first_name: 'Ada' } } },
				{ message: { chat: { id: -222, type: 'group', title: 'Family' } } },
			],
		});
		const result = await discoverTelegramChats(TOKEN);
		expect(result.ok).toBe(true);
		expect(result.chats).toEqual([
			{ chatId: '111', name: 'Ada', type: 'private' },
			{ chatId: '-222', name: 'Family', type: 'group' },
		]);
	});

	it('explains the webhook limitation when discovery fails', async () => {
		mockTelegram({ ok: false, description: "Conflict: can't use getUpdates while webhook is active" }, 409);
		const result = await discoverTelegramChats(TOKEN);
		expect(result.ok).toBe(false);
		expect(result.error).toContain('webhook');
	});
});
