import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { BASE_URL, createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

describe('authentication', () => {
	it('rejects unauthenticated API requests', async () => {
		const response = await worker.fetch(
			testRequest('/api/reminders'),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({ error: 'Not signed in' });
	});

	it('redirects the dashboard to the home page when signed out', async () => {
		const response = await worker.fetch(
			testRequest('/dashboard'),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(302);
		expect(response.headers.get('location')).toBe('/');
	});

	it('serves the dashboard shell when signed in', async () => {
		const user = await createUser('dashboard@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/dashboard', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('text/html');

		const html = await response.text();
		expect(html).toContain('id="reminder-form"');
		expect(html).toContain('href="#channels"');
		expect(html).toContain('Delivery schedule');
		expect(html).toContain('id="delete-account"');
		expect(html).toContain('id="delete-account-dialog"');
		expect(html).toContain('id="delete-confirm-input"');
		expect(html).toContain('id="confirm-dialog"');
		expect(html).toContain('id="add-reminder"');
		expect(html).toContain('id="reminder-dialog"');
		expect(html).toContain('id="empty-add-reminder"');
		expect(html).toContain('id="schedule-summary"');
		expect(html).toContain('id="edit-schedule"');
		expect(html).toContain('id="telegram-setup"');
		expect(html).toContain('id="status-card"');
		expect(html).toContain('id="status-dot"');
		expect(html).toContain('id="status-label"');
		expect(html).not.toContain('confirm(');
		expect(html).not.toContain('prompt(');
		expect(html).not.toContain('alert(');
		expect(html).toContain('id="reminder-template"');
		expect(html).toContain('id="status-card"');
	});


	it('serves the dashboard client bundle without caching it', async () => {
		const response = await worker.fetch(
			testRequest('/dashboard.js'),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('application/javascript');
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.text()).toContain('api/status');
	});

	it('treats expired sessions as signed out and deletes them', async () => {
		const user = await createUser('expired@example.com');
		const cookie = await createSessionCookie(user.id, -1000);

		const response = await worker.fetch(
			testRequest('/api/me', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(401);

		const sessions = await env.DB.prepare('SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?')
			.bind(user.id)
			.first<{ count: number }>();
		expect(sessions?.count).toBe(0);
	});

	it('rejects an OAuth callback with a mismatched state', async () => {
		const request = testRequest(
			'/auth/google/callback?code=abc&state=wrong',
		);
		request.headers.set('cookie', 'bb_oauth_state=expected');

		const response = await worker.fetch(request, testEnv, createExecutionContext());
		expect(response.status).toBe(400);
	});

	it('completes the OAuth callback and creates a session', async () => {
		const oauthEnv = {
			...testEnv,
			GOOGLE_CLIENT_ID: 'client-id',
			GOOGLE_CLIENT_SECRET: 'client-secret',
		} as Env;

		const originalFetch = globalThis.fetch;
		globalThis.fetch = (async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url.startsWith('https://oauth2.googleapis.com/token')) {
				return Response.json({ access_token: 'access-token' });
			}
			if (url.startsWith('https://openidconnect.googleapis.com/v1/userinfo')) {
				return Response.json({
					sub: 'google-sub-1',
					email: 'oauth@example.com',
					email_verified: true,
					name: 'OAuth User',
				});
			}
			throw new Error(`Unexpected fetch: ${url}`);
		}) as typeof fetch;

		try {
			const request = testRequest('/auth/google/callback?code=abc&state=state-123');
			request.headers.set('cookie', 'bb_oauth_state=state-123');

			const response = await worker.fetch(request, oauthEnv, createExecutionContext());
			expect(response.status).toBe(302);
			expect(response.headers.get('location')).toBe('/dashboard');

			const setCookie = response.headers.get('set-cookie') ?? '';
			const match = setCookie.match(/bb_session=([^;,]+)/);
			expect(match).not.toBeNull();
			expect(setCookie).toContain('Max-Age=10800');

			const meResponse = await worker.fetch(
				testRequest('/api/me', `bb_session=${match?.[1]}`),
				oauthEnv,
				createExecutionContext(),
			);
			expect(meResponse.status).toBe(200);
			const body = (await meResponse.json()) as { user: { email: string } };
			expect(body.user.email).toBe('oauth@example.com');
		} finally {
			globalThis.fetch = originalFetch;
		}
	});
});
