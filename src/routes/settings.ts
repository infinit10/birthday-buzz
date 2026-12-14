import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json, NO_STORE, readJson } from '../lib/http';
import { DEFAULT_REMINDER_TEMPLATE } from '../lib/messages';
import { readSettings, updateSettings } from '../services/settings';
import { handleRouteError } from './errors';

export async function handleSettings(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	const method = request.method.toUpperCase();

	try {
		if (method === 'GET') {
			return json(
				{
					settings: readSettings(user),
					defaultTemplate: DEFAULT_REMINDER_TEMPLATE,
				},
				200,
				NO_STORE,
			);
		}

		if (method === 'PUT') {
			const body = await readJson<unknown>(request);
			return json(
				{
					settings: await updateSettings(env, user, body),
					defaultTemplate: DEFAULT_REMINDER_TEMPLATE,
				},
				200,
				NO_STORE,
			);
		}

		return errorJson('Method not allowed', 405);
	} catch (error) {
		return handleRouteError(error, 'Settings API error:');
	}
}
