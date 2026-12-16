import Env from '../interfaces/env.interface';
import { clearedSessionCookie, getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json, NO_STORE } from '../lib/http';
import { deleteAccount, exportAccount } from '../services/account';
import { handleRouteError } from './errors';

export async function handleAccount(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	if (request.method.toUpperCase() !== 'DELETE') {
		return errorJson('Method not allowed', 405);
	}

	try {
		await deleteAccount(env, user.id);

		return json(
			{ ok: true },
			200,
			{ ...NO_STORE, 'set-cookie': clearedSessionCookie(request) },
		);
	} catch (error) {
		return handleRouteError(error, 'Account API error:');
	}
}

export async function handleExport(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	if (request.method.toUpperCase() !== 'GET') {
		return errorJson('Method not allowed', 405);
	}

	try {
		const payload = await exportAccount(env, user);

		return json(payload, 200, {
			...NO_STORE,
			'content-disposition': 'attachment; filename="birthdaybuzz-export.json"',
		});
	} catch (error) {
		return handleRouteError(error, 'Account API error:');
	}
}
