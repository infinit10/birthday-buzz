import { createExecutionContext, env } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { decryptJson } from '../src/lib/crypto';
import { twilioProvider } from '../src/providers/twilio';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

const CREDENTIALS = {
	accountSid: 'ACtest-account-sid-0000000000000000',
	authToken: 'super-secret-token',
	from: '+14155238886',
};

function stubTwilio(handler: (url: string, init?: RequestInit) => Response) {
	const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
		handler(String(input), init),
	);
	vi.stubGlobal('fetch', mock);
	return mock;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('Twilio provider', () => {
	it('validates account credentials', async () => {
		stubTwilio(() => Response.json({ friendly_name: 'Test', status: 'active' }));

		const result = await twilioProvider.validate(CREDENTIALS);
		expect(result.ok).toBe(true);
		expect(result.metadata?.friendlyName).toBe('Test');
	});

	it('rejects invalid credentials', async () => {
		stubTwilio(() => Response.json({ message: 'Authentication Error' }, { status: 401 }));

		const result = await twilioProvider.validate(CREDENTIALS);
		expect(result.ok).toBe(false);
		expect(result.error).toContain('rejected');
	});

	it('sends a free-form WhatsApp message', async () => {
		const mock = stubTwilio(() => Response.json({ sid: 'SM123' }, { status: 201 }));

		const result = await twilioProvider.send({
			credentials: CREDENTIALS,
			recipient: '+919876543210',
			message: { text: 'hello' },
		});

		expect(result).toEqual({ success: true, providerMessageId: 'SM123' });

		const [url, init] = mock.mock.calls[0];
		expect(String(url)).toContain('/Messages.json');
		const form = new URLSearchParams(String(init?.body));
		expect(form.get('To')).toBe('whatsapp:+919876543210');
		expect(form.get('From')).toBe('whatsapp:+14155238886');
		expect(form.get('Body')).toBe('hello');
		expect(form.get('ContentSid')).toBeNull();
	});

	it('uses the content template when configured', async () => {
		const mock = stubTwilio(() => Response.json({ sid: 'SM456' }, { status: 201 }));

		const result = await twilioProvider.send({
			credentials: CREDENTIALS,
			recipient: '+919876543210',
			message: {
				text: 'ignored',
				template: { name: 'birthday', language: 'en', variables: ['Ada'] },
			},
			config: { contentSid: 'HX123' },
		});

		expect(result.success).toBe(true);
		const form = new URLSearchParams(String(mock.mock.calls[0][1]?.body));
		expect(form.get('ContentSid')).toBe('HX123');
		expect(JSON.parse(form.get('ContentVariables') ?? '{}')).toEqual({ '1': 'Ada' });
	});

	it('maps retryable and non-retryable errors', async () => {
		stubTwilio(() => Response.json({ message: 'Too many requests' }, { status: 429 }));
		const throttled = await twilioProvider.send({
			credentials: CREDENTIALS,
			recipient: '+919876543210',
			message: { text: 'hi' },
		});
		expect(throttled.retryable).toBe(true);

		stubTwilio(() =>
			Response.json({ code: 63016, message: 'Template required' }, { status: 400 }),
		);
		const rejected = await twilioProvider.send({
			credentials: CREDENTIALS,
			recipient: '+919876543210',
			message: { text: 'hi' },
		});
		expect(rejected.retryable).toBe(false);
		expect(rejected.error).toContain('Template required');
	});
});

describe('Twilio channel API', () => {
	it('connects a WhatsApp channel and encrypts credentials', async () => {
		stubTwilio(() => Response.json({ friendly_name: 'Test', status: 'active' }));
		const user = await createUser('twilio-channel@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/channels', cookie, {
				method: 'POST',
				body: JSON.stringify({
					type: 'whatsapp_twilio',
					label: 'My WhatsApp',
					credentials: CREDENTIALS,
					recipient: '+91 (98765) 43210',
					config: { contentSid: 'HX123' },
				}),
			}),
			testEnv,
			createExecutionContext(),
		);

		expect(response.status).toBe(201);
		const body = (await response.json()) as {
			channel: { id: string; type: string; recipient: string; config: { contentSid?: string } };
		};
		expect(body.channel).toMatchObject({
			type: 'whatsapp_twilio',
			recipient: '+919876543210',
			config: { contentSid: 'HX123' },
		});
		expect(JSON.stringify(body)).not.toContain(CREDENTIALS.authToken);

		const row = await env.DB.prepare(
			'SELECT credentials_enc FROM channels WHERE id = ?',
		)
			.bind(body.channel.id)
			.first<{ credentials_enc: string }>();
		const decrypted = await decryptJson<{ accountSid: string }>(
			env.ENCRYPTION_KEY,
			row!.credentials_enc,
		);
		expect(decrypted.accountSid).toBe(CREDENTIALS.accountSid);
	});
});
