import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { html, NO_STORE, redirect, withSecurityHeaders } from '../lib/http';
import views from '../views/index';

export async function handleHome(request: Request, env: Env): Promise<Response> {
	if (await getSessionUser(env, request)) return redirect('/dashboard');
	return withSecurityHeaders(html(views.home));
}

export async function handleDashboard(request: Request, env: Env): Promise<Response> {
	if (!(await getSessionUser(env, request))) return redirect('/');
	return withSecurityHeaders(html(views.dashboard, 200, NO_STORE));
}

export function handlePrivacyPolicy(): Response {
	return withSecurityHeaders(html(views.privacyPolicy));
}
