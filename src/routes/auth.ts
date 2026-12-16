import Env from '../interfaces/env.interface';
import {
	OAUTH_STATE_COOKIE,
	clearedSessionCookie,
	createSession,
	destroySession,
	getSessionUser,
	statesMatch,
	upsertGoogleUser,
} from '../lib/auth';
import { buildGoogleAuthUrl, exchangeGoogleCode } from '../lib/google';
import {
	clearCookie,
	errorJson,
	escapeHtml,
	getCookie,
	html,
	isSecureRequest,
	redirect,
	serializeCookie,
} from '../lib/http';

function errorPage(title: string, message: string, status = 400): Response {
	return html(
		`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)} - BirthdayBuzz</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#eaf6ff;color:#333;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}
.card{background:#fff;padding:32px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.08);max-width:420px;text-align:center}a{color:#007acc}</style></head>
<body><div class="card"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><p><a href="/">Back to BirthdayBuzz</a></p></div></body></html>`,
		status,
	);
}

export async function handleGoogleStart(request: Request, env: Env): Promise<Response> {
	if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
		return errorJson('Google OAuth is not configured on this deployment', 500);
	}

	if (await getSessionUser(env, request)) {
		return redirect('/dashboard');
	}

	const state = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
	const url = buildGoogleAuthUrl(env, state);

	return redirect(url, 302, {
		'set-cookie': serializeCookie(OAUTH_STATE_COOKIE, state, {
			secure: isSecureRequest(request),
			httpOnly: true,
			sameSite: 'Lax',
			path: '/',
			maxAgeSeconds: 600,
		}),
	});
}

export async function handleGoogleCallback(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const stateCookie = getCookie(request, OAUTH_STATE_COOKIE);
	const receivedState = url.searchParams.get('state');

	const stateCookieHeader = clearCookie(OAUTH_STATE_COOKIE, {
		secure: isSecureRequest(request),
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
	});

	if (!statesMatch(stateCookie, receivedState)) {
		const response = errorPage('Sign-in failed', 'The sign-in request expired or was tampered with. Please try again.');
		response.headers.append('set-cookie', stateCookieHeader);
		return response;
	}

	if (url.searchParams.get('error')) {
		return errorPage('Sign-in cancelled', 'Google sign-in was cancelled. Please try again.');
	}

	const code = url.searchParams.get('code');
	if (!code) {
		return errorPage('Sign-in failed', 'Google did not return an authorization code.');
	}

	const result = await exchangeGoogleCode(env, code);
	if (!result.ok) {
		return errorPage('Sign-in failed', result.error, 502);
	}

	const user = await upsertGoogleUser(env, result.profile);
	const cookie = await createSession(env, request, user.id);

	const headers = new Headers({ location: '/dashboard' });
	headers.append('set-cookie', cookie);
	headers.append('set-cookie', stateCookieHeader);
	return new Response(null, { status: 302, headers });
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
	if (request.method.toUpperCase() !== 'POST') return errorJson('Method not allowed', 405);

	await destroySession(env, request);
	return redirect('/', 303, {
		'set-cookie': clearedSessionCookie(request),
	});
}
