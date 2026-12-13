import Env from '../interfaces/env.interface';
import { GoogleProfile } from './auth';

interface TokenResponse {
	access_token?: string;
	id_token?: string;
	error?: string;
	error_description?: string;
}

interface UserInfoResponse {
	sub?: string;
	email?: string;
	email_verified?: boolean;
	name?: string;
	picture?: string;
}

export function buildGoogleAuthUrl(env: Env, state: string): string {
	const params = new URLSearchParams({
		client_id: env.GOOGLE_CLIENT_ID,
		redirect_uri: `${env.APP_BASE_URL.replace(/\/$/, '')}/auth/google/callback`,
		response_type: 'code',
		scope: 'openid email profile',
		state,
		prompt: 'select_account',
	});
	return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

type ExchangeResult =
	| { ok: true; profile: GoogleProfile }
	| { ok: false; error: string };

export async function exchangeGoogleCode(env: Env, code: string): Promise<ExchangeResult> {
	const body = new URLSearchParams({
		code,
		client_id: env.GOOGLE_CLIENT_ID,
		client_secret: env.GOOGLE_CLIENT_SECRET,
		redirect_uri: `${env.APP_BASE_URL.replace(/\/$/, '')}/auth/google/callback`,
		grant_type: 'authorization_code',
	});

	let tokenResponse: Response;
	try {
		tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
			method: 'POST',
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
			body: body.toString(),
		});
	} catch {
		return { ok: false, error: 'Could not reach Google' };
	}

	const tokens = (await tokenResponse.json().catch(() => ({}))) as TokenResponse;
	if (!tokenResponse.ok || !tokens.access_token) {
		console.error('Google token exchange failed:', tokens.error ?? tokenResponse.status);
		return { ok: false, error: 'Google rejected the sign-in request' };
	}

	let userInfoResponse: Response;
	try {
		userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
			headers: { authorization: `Bearer ${tokens.access_token}` },
		});
	} catch {
		return { ok: false, error: 'Could not load your Google profile' };
	}

	const info = (await userInfoResponse.json().catch(() => ({}))) as UserInfoResponse;
	if (!userInfoResponse.ok || !info.sub || !info.email) {
		return { ok: false, error: 'Google did not return a usable profile' };
	}
	if (info.email_verified === false) {
		return { ok: false, error: 'Your Google e-mail address is not verified' };
	}

	return {
		ok: true,
		profile: {
			sub: info.sub,
			email: info.email,
			name: info.name,
			picture: info.picture,
			email_verified: info.email_verified,
		},
	};
}
