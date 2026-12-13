import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, json } from '../lib/http';

export async function handleMe(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	return json(
		{
			user: {
				id: user.id,
				email: user.email,
				name: user.name,
				avatarUrl: user.avatar_url,
				timezone: user.timezone,
				sendHour: user.send_hour,
			},
		},
		200,
		{ 'cache-control': 'no-store' },
	);
}
