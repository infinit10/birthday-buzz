import Env from './interfaces/env.interface';
import { getSessionUser } from './lib/auth';
import { errorJson, html, redirect } from './lib/http';
import { sendScheduledReminders } from './lib/scheduler';
import { handleGoogleCallback, handleGoogleStart, handleLogout } from './routes/auth';
import { handleAccount, handleExport } from './routes/account';
import { handleAdminRewrap } from './routes/admin';
import { handleDashboardScript } from './routes/assets';
import { handleChannels } from './routes/channels';
import { handleMe } from './routes/me';
import { handleReminders } from './routes/reminders';
import { handleSettings } from './routes/settings';
import { handleStatus } from './routes/status';

import views from './views/index';

const NO_STORE = { 'cache-control': 'no-store' };

function withSecurityHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('x-content-type-options', 'nosniff');
	headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	headers.set('x-frame-options', 'DENY');
	headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	return new Response(response.body, { status: response.status, headers });
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url: URL = new URL(request.url);
		const path = url.pathname;

		try {
			if (path === '/') {
				if (await getSessionUser(env, request)) return redirect('/dashboard');
				return withSecurityHeaders(html(views.home));
			}

			if (path === '/dashboard') {
				if (!(await getSessionUser(env, request))) return redirect('/');
				return withSecurityHeaders(html(views.dashboard, 200, NO_STORE));
			}

			if (path === '/dashboard.js') {
				return handleDashboardScript();
			}

			if (path === '/privacy-policy') {
				return withSecurityHeaders(html(views.privacyPolicy));
			}

			if (path === '/auth/google') {
				return handleGoogleStart(request, env);
			}

			if (path === '/auth/google/callback') {
				return handleGoogleCallback(request, env);
			}

			if (path === '/auth/logout') {
				if (request.method.toUpperCase() !== 'POST') return errorJson('Method not allowed', 405);
				return handleLogout(request, env);
			}

			if (path === '/health') {
				return Response.json({ ok: true });
			}

			if (path === '/api/me') {
				if (request.method.toUpperCase() !== 'GET') return errorJson('Method not allowed', 405);
				return handleMe(request, env);
			}

			if (path === '/api/reminders' || path.startsWith('/api/reminders/')) {
				return handleReminders(request, env);
			}

			if (path === '/api/channels' || path.startsWith('/api/channels/')) {
				return handleChannels(request, env);
			}

			if (path === '/api/settings') {
				return handleSettings(request, env);
			}

			if (path === '/api/status') {
				return handleStatus(request, env);
			}

			if (path === '/api/account') {
				return handleAccount(request, env);
			}

			if (path === '/api/account/export') {
				return handleExport(request, env);
			}

			if (path === '/api/admin/rewrap-credentials') {
				return handleAdminRewrap(request, env);
			}

			if (path.startsWith('/api/')) {
				return errorJson('Not found', 404);
			}

			return new Response('Not found', { status: 404 });
		} catch (error) {
			console.error('Worker fetch error:', error instanceof Error ? error.message : error);
			return errorJson('Something went wrong', 500);
		}
	},

	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(sendScheduledReminders(env));
	},
} satisfies ExportedHandler<Env>;
