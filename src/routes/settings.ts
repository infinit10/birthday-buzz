import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json, readJson } from '../lib/http';
import { isValidSendHour, isValidTimezone } from '../lib/validate';

const NO_STORE = { 'cache-control': 'no-store' };

export async function handleSettings(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	const method = request.method.toUpperCase();

	if (method === 'GET') {
		return json(
			{ settings: { timezone: user.timezone, sendHour: user.send_hour } },
			200,
			NO_STORE,
		);
	}

	if (method === 'PUT') {
		const body = await readJson<Record<string, unknown>>(request);
		if (!body) return errorJson('Expected a JSON body');

		if (!isValidTimezone(body.timezone)) {
			return errorJson('Enter a valid IANA timezone, e.g. Asia/Kolkata');
		}
		if (!isValidSendHour(body.sendHour)) {
			return errorJson('Send hour must be an integer between 0 and 23');
		}

		await env.DB.prepare(
			'UPDATE users SET timezone = ?, send_hour = ?, updated_at = ? WHERE id = ?',
		)
			.bind(body.timezone, body.sendHour, new Date().toISOString(), user.id)
			.run();

		return json(
			{ settings: { timezone: body.timezone, sendHour: body.sendHour } },
			200,
			NO_STORE,
		);
	}

	return errorJson('Method not allowed', 405);
}
