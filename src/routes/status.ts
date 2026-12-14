import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, json, NO_STORE } from '../lib/http';
import { getDashboardStatus } from '../services/status';

export async function handleStatus(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	if (request.method.toUpperCase() !== 'GET') {
		return errorJson('Method not allowed', 405);
	}

	return json({ status: await getDashboardStatus(env, user) }, 200, NO_STORE);
}
