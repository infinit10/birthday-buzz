import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, json, NO_STORE } from '../lib/http';
import { getProfile } from '../services/me';

export async function handleMe(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	if (request.method.toUpperCase() !== 'GET') {
		return errorJson('Method not allowed', 405);
	}

	return json({ user: getProfile(user) }, 200, NO_STORE);
}
