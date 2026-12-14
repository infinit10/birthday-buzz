import Env from '../interfaces/env.interface';
import { errorJson } from '../lib/http';
import { handleAccount, handleExport } from './account';
import { handleAdminRewrap } from './admin';
import { handleDashboardScript } from './assets';
import { handleGoogleCallback, handleGoogleStart, handleLogout } from './auth';
import { handleChannels } from './channels';
import { handleHealth } from './health';
import { handleMe } from './me';
import { handleDashboard, handleHome, handlePrivacyPolicy } from './pages';
import { handleReminders } from './reminders';
import { handleSettings } from './settings';
import { handleStatus } from './status';

/**
 * Dispatches a request to the matching route handler. The worker entry wraps
 * this in the top-level error boundary.
 */
export async function handleRequest(request: Request, env: Env): Promise<Response> {
	const url: URL = new URL(request.url);
	const path = url.pathname;

	if (path === '/') return handleHome(request, env);

	if (path === '/dashboard') return handleDashboard(request, env);

	if (path === '/dashboard.js') return handleDashboardScript();

	if (path === '/privacy-policy') return handlePrivacyPolicy();

	if (path === '/auth/google') return handleGoogleStart(request, env);

	if (path === '/auth/google/callback') return handleGoogleCallback(request, env);

	if (path === '/auth/logout') return handleLogout(request, env);

	if (path === '/health') return handleHealth();

	if (path === '/api/me') return handleMe(request, env);

	if (path === '/api/reminders' || path.startsWith('/api/reminders/')) {
		return handleReminders(request, env);
	}

	if (path === '/api/channels' || path.startsWith('/api/channels/')) {
		return handleChannels(request, env);
	}

	if (path === '/api/settings') return handleSettings(request, env);

	if (path === '/api/status') return handleStatus(request, env);

	if (path === '/api/account') return handleAccount(request, env);

	if (path === '/api/account/export') return handleExport(request, env);

	if (path === '/api/admin/rewrap-credentials') {
		return handleAdminRewrap(request, env);
	}

	if (path.startsWith('/api/')) return errorJson('Not found', 404);

	return new Response('Not found', { status: 404 });
}
