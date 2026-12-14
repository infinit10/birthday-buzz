import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json, NO_STORE, readJson } from '../lib/http';
import { checkRateLimit } from '../lib/rateLimit';
import {
	connectChannel,
	discoverChats,
	listChannels,
	removeChannel,
	testChannel,
} from '../services/channels';
import { handleRouteError } from './errors';

async function enforceRateLimit(
	env: Env,
	userId: string,
	action: string,
	limit: number,
	windowSeconds: number,
): Promise<Response | null> {
	const result = await checkRateLimit(env, `${action}:${userId}`, limit, windowSeconds);
	if (result.allowed) return null;
	return errorJson('Too many attempts. Please wait a few minutes and try again.', 429);
}

export async function handleChannels(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	const url = new URL(request.url);
	const method = request.method.toUpperCase();

	try {
		if (url.pathname === '/api/channels' && method === 'GET') {
			return json({ channels: await listChannels(env, user.id) }, 200, NO_STORE);
		}

		if (url.pathname === '/api/channels/telegram/discover' && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'discover', 10, 600);
			if (limited) return limited;

			const body = await readJson<unknown>(request);
			return json({ chats: await discoverChats(body) }, 200, NO_STORE);
		}

		if (url.pathname === '/api/channels' && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'connect', 10, 3600);
			if (limited) return limited;

			const body = await readJson<unknown>(request);
			const channel = await connectChannel(env, user.id, body);
			return json({ channel }, 201, NO_STORE);
		}

		const testMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/test$/);
		if (testMatch && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'test', 5, 600);
			if (limited) return limited;

			const result = await testChannel(env, user.id, decodeURIComponent(testMatch[1]));
			return json(result, 200, NO_STORE);
		}

		const detailMatch = url.pathname.match(/^\/api\/channels\/([^/]+)$/);
		if (detailMatch && method === 'DELETE') {
			await removeChannel(env, user.id, decodeURIComponent(detailMatch[1]));
			return json({ ok: true }, 200, NO_STORE);
		}

		return errorJson('Not found', 404);
	} catch (error) {
		return handleRouteError(error, 'Channel API error:');
	}
}
