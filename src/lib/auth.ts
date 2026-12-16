import Env from '../interfaces/env.interface';
import { isSecureRequest, getCookie, serializeCookie, clearCookie } from './http';
import { newId, nowIso } from './db';
import { randomToken, sha256Hex, secureCompare } from './crypto';

export const SESSION_COOKIE = 'bb_session';
export const OAUTH_STATE_COOKIE = 'bb_oauth_state';
const SESSION_TTL_MS = 3 * 60 * 60 * 1000;

export interface UserRecord {
	id: string;
	google_sub: string | null;
	email: string;
	name: string | null;
	avatar_url: string | null;
	timezone: string;
	send_hour: number;
	reminder_template: string | null;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
}

export interface GoogleProfile {
	sub: string;
	email: string;
	name?: string;
	picture?: string;
	email_verified?: boolean;
}

export function sessionCookie(request: Request, token: string): string {
	return serializeCookie(SESSION_COOKIE, token, {
		secure: isSecureRequest(request),
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
		maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
	});
}

export function clearedSessionCookie(request: Request): string {
	return clearCookie(SESSION_COOKIE, {
		secure: isSecureRequest(request),
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
	});
}

export async function createSession(
	env: Env,
	request: Request,
	userId: string,
): Promise<string> {
	const token = randomToken(32);
	const id = await sha256Hex(token);
	const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

	await env.DB.prepare(
		'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)',
	)
		.bind(id, userId, expiresAt)
		.run();

	return sessionCookie(request, token);
}

export async function destroySession(env: Env, request: Request): Promise<void> {
	const token = getCookie(request, SESSION_COOKIE);
	if (!token) return;
	const id = await sha256Hex(token);
	await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run();
}

type SessionRow = UserRecord & { session_expires_at: string };

export async function getSessionUser(env: Env, request: Request): Promise<UserRecord | null> {
	const token = getCookie(request, SESSION_COOKIE);
	if (!token) return null;

	const id = await sha256Hex(token);
	const row = await env.DB.prepare(
		`SELECT u.*, s.expires_at AS session_expires_at
		 FROM sessions s
		 JOIN users u ON u.id = s.user_id
		 WHERE s.id = ?
		 LIMIT 1`,
	)
		.bind(id)
		.first<SessionRow>();

	if (!row) return null;

	if (new Date(row.session_expires_at).getTime() <= Date.now()) {
		await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run();
		return null;
	}

	if (row.deleted_at) return null;

	const { session_expires_at: _expires, ...user } = row;
	return user;
}

export async function upsertGoogleUser(env: Env, profile: GoogleProfile): Promise<UserRecord> {
	if (!profile.sub || !profile.email) {
		throw new Error('Google profile is missing a subject or e-mail');
	}

	const email = profile.email.toLowerCase();
	const existing = await env.DB.prepare(
		'SELECT * FROM users WHERE google_sub = ? OR email = ? LIMIT 1',
	)
		.bind(profile.sub, email)
		.first<UserRecord>();

	let userId: string;
	if (existing) {
		userId = existing.id;
		await env.DB.prepare(
			`UPDATE users
			 SET google_sub = ?, email = ?, name = ?, avatar_url = ?, updated_at = ?
			 WHERE id = ?`,
		)
			.bind(
				profile.sub,
				email,
				profile.name ?? existing.name,
				profile.picture ?? existing.avatar_url,
				nowIso(),
				userId,
			)
			.run();
	} else {
		userId = newId();
		await env.DB.prepare(
			`INSERT INTO users (id, google_sub, email, name, avatar_url)
			 VALUES (?, ?, ?, ?, ?)`,
		)
			.bind(userId, profile.sub, email, profile.name ?? null, profile.picture ?? null)
			.run();
	}

	const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
		.bind(userId)
		.first<UserRecord>();

	if (!user) throw new Error('Failed to load the signed-in user');
	return user;
}

export function statesMatch(expected: string | null, received: string | null): boolean {
	if (!expected || !received) return false;
	return secureCompare(expected, received);
}
