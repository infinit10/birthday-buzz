import { env } from 'cloudflare:test';
import { randomToken, sha256Hex } from '../src/lib/crypto';
import { newId } from '../src/lib/db';
import type { UserRecord } from '../src/lib/auth';

export const BASE_URL = 'http://localhost:8787';

export async function createUser(email: string, name = 'Test User'): Promise<UserRecord> {
	const id = newId();
	await env.DB.prepare('INSERT INTO users (id, email, name) VALUES (?, ?, ?)')
		.bind(id, email, name)
		.run();
	const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
		.bind(id)
		.first<UserRecord>();
	if (!user) throw new Error('Failed to create test user');
	return user;
}

export async function createSessionCookie(
	userId: string,
	expiresInMs = 60 * 60 * 1000,
): Promise<string> {
	const token = randomToken(32);
	const id = await sha256Hex(token);
	await env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')
		.bind(id, userId, new Date(Date.now() + expiresInMs).toISOString())
		.run();
	return `bb_session=${token}`;
}

export function testRequest(
	path: string,
	cookie?: string,
	init: RequestInit = {},
): Request {
	const headers = new Headers(init.headers);
	if (cookie) headers.set('cookie', cookie);
	if (init.body && !headers.has('content-type')) {
		headers.set('content-type', 'application/json');
	}
	return new Request(`${BASE_URL}${path}`, { ...init, headers });
}
