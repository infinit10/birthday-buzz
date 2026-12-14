import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json, NO_STORE, readJson } from '../lib/http';
import {
	createReminder,
	deleteReminder,
	listReminders,
	updateReminder,
} from '../services/reminders';
import { handleRouteError } from './errors';

/**
 * Handles /api/reminders and /api/reminders/:id.
 * Every query is scoped by the authenticated user's id.
 */
export async function handleReminders(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	const url = new URL(request.url);
	const method = request.method.toUpperCase();
	const detailMatch = url.pathname.match(/^\/api\/reminders\/([^/]+)$/);

	try {
		if (url.pathname === '/api/reminders' && method === 'GET') {
			return json({ reminders: await listReminders(env, user.id) }, 200, NO_STORE);
		}

		if (url.pathname === '/api/reminders' && method === 'POST') {
			const body = await readJson<unknown>(request);
			const reminder = await createReminder(env, user.id, body);
			return json({ reminder }, 201, NO_STORE);
		}

		if (detailMatch) {
			const id = decodeURIComponent(detailMatch[1]);

			if (method === 'PUT') {
				const body = await readJson<unknown>(request);
				const reminder = await updateReminder(env, user.id, id, body);
				return json({ reminder }, 200, NO_STORE);
			}

			if (method === 'DELETE') {
				await deleteReminder(env, user.id, id);
				return json({ ok: true }, 200, NO_STORE);
			}
		}

		return errorJson('Not found', 404);
	} catch (error) {
		return handleRouteError(error, 'Reminder API error:');
	}
}
