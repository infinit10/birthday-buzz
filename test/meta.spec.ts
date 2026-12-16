import { createExecutionContext, env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { metaProvider } from '../src/providers/meta';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

const CREDENTIALS = {
	accessToken: 'EAAG-super-secret-token',
	phoneNumberId: '123456789012345',
};

function stubMeta(handler: (url: string, init?: RequestInit) => Response) {
	const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
		handler(String(input), init),
	);
	vi.stubGlobal('fetch', mock);
	return mock;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('Meta WhatsApp Cloud provider', () => {
	it('validates the access token and phone number ID', async () => {
		stubMeta(() =>
			Response.json({ display_phone_number: '+1 555 000 0000', verified_name: 'Test' }),
		);

		const result = await metaProvider.validate(CREDENTIALS);
		expect(result.ok).toBe(true);
		expect(result.metadata?.verifiedName).toBe('Test');
	});

	it('rejects invalid credentials', async () => {
		stubMeta(() => Response.json({ error: { message: 'Invalid OAuth token' } }, { status: 401 }));

		const result = await metaProvider.validate(CREDENTIALS);
		expect(result.ok).toBe(false);
		expect(result.error).toContain('rejected');
	});

	it('sends an approved template with the birthday name', async () => {
		const mock = stubMeta(() => Response.json({ messages: [{ id: 'wamid.123' }] }));

		const result = await metaProvider.send({
			credentials: CREDENTIALS,
			recipient: '+919876543210',
			message: {
				text: 'ignored',
				template: { name: 'birthday_reminder', language: 'en_US', variables: ['Ada'] },
			},
			config: { templateName: 'birthday_reminder', languageCode: 'en_US' },
		});

		expect(result).toEqual({ success: true, providerMessageId: 'wamid.123' });

		const [url, init] = mock.mock.calls[0];
		expect(String(url)).toContain('/123456789012345/messages');
		const payload = JSON.parse(String(init?.body));
		expect(payload).toMatchObject({
			messaging_product: 'whatsapp',
			to: '919876543210',
			type: 'template',
			template: {
				name: 'birthday_reminder',
				language: { code: 'en_US' },
				components: [
					{ type: 'body', parameters: [{ type: 'text', text: 'Ada' }] },
				],
			},
		});
	});

	it('falls back to a text message when no template is configured', async () => {
		const mock = stubMeta(() => Response.json({ messages: [{ id: 'wamid.456' }] }));

		const result = await metaProvider.send({
			credentials: CREDENTIALS,
			recipient: '919876543210',
			message: { text: 'hello' },
			config: {},
		});

		expect(result.success).toBe(true);
		const payload = JSON.parse(String(mock.mock.calls[0][1]?.body));
		expect(payload).toMatchObject({
			type: 'text',
			to: '919876543210',
			text: { body: 'hello' },
		});
	});

	it('maps template and rate-limit errors', async () => {
		stubMeta(() =>
			Response.json(
				{ error: { code: 131047, message: 'Re-engagement message' } },
				{ status: 400 },
			),
		);
		const rejected = await metaProvider.send({
			credentials: CREDENTIALS,
			recipient: '919876543210',
			message: { text: 'hi' },
		});
		expect(rejected.retryable).toBe(false);
		expect(rejected.error).toContain('template');

		stubMeta(() => Response.json({ error: { message: 'Rate limited' } }, { status: 429 }));
		const throttled = await metaProvider.send({
			credentials: CREDENTIALS,
			recipient: '919876543210',
			message: { text: 'hi' },
		});
		expect(throttled.retryable).toBe(true);
	});
});

describe('Meta channel API', () => {
	it('connects a Meta WhatsApp channel', async () => {
		stubMeta(() =>
			Response.json({ display_phone_number: '+1 555 000 0000', verified_name: 'Test' }),
		);
		const user = await createUser('meta-channel@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/channels', cookie, {
				method: 'POST',
				body: JSON.stringify({
					type: 'whatsapp_meta',
					label: 'Meta WhatsApp',
					credentials: CREDENTIALS,
					recipient: '+91 (98765) 43210',
					config: { templateName: 'birthday_reminder', languageCode: 'en_US' },
				}),
			}),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(201);
		const body = (await response.json()) as {
			channel: { type: string; recipient: string; config: Record<string, unknown> };
		};
		expect(body.channel).toMatchObject({
			type: 'whatsapp_meta',
			recipient: '+919876543210',
			config: { templateName: 'birthday_reminder', languageCode: 'en_US' },
		});
		expect(JSON.stringify(body)).not.toContain(CREDENTIALS.accessToken);
	});
});
