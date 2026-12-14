import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';

const testEnv = env as unknown as Env;
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function request(path: string): Request {
	return new IncomingRequest(`http://example.com${path}`);
}

describe('worker routes', () => {
	it('serves the home page', async () => {
		const response = await worker.fetch(request('/'), testEnv, createExecutionContext());
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('text/html');
		expect(await response.text()).toContain('BirthdayBuzz');
	});

	it('serves the privacy policy', async () => {
		const response = await worker.fetch(request('/privacy-policy'), testEnv, createExecutionContext());
		expect(response.status).toBe(200);
		const html = await response.text();
		expect(html).toContain('Privacy Policy');
		expect(html).toContain('hosted birthday reminder service');
		expect(html).not.toContain('self-hosted');
	});

	it('exposes a health endpoint', async () => {
		const response = await worker.fetch(request('/health'), testEnv, createExecutionContext());
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ ok: true });
	});

	it('returns 404 for unknown routes', async () => {
		const response = await worker.fetch(request('/nope'), testEnv, createExecutionContext());
		expect(response.status).toBe(404);
	});
});
