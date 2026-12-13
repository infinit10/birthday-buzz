import Env from '../interfaces/env.interface';
import { clearedSessionCookie, getSessionUser } from '../lib/auth';
import { errorJson, guardSameOrigin, json } from '../lib/http';
import { logEvent } from '../lib/log';

const NO_STORE = { 'cache-control': 'no-store' };

export async function handleAccount(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	if (request.method.toUpperCase() !== 'DELETE') {
		return errorJson('Method not allowed', 405);
	}

	try {
		// D1 foreign keys are not always enforced, so clean up explicitly.
		await env.DB.batch([
			env.DB.prepare('DELETE FROM deliveries WHERE user_id = ?').bind(user.id),
			env.DB.prepare('DELETE FROM channels WHERE user_id = ?').bind(user.id),
			env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(user.id),
			env.DB.prepare('DELETE FROM oauth_accounts WHERE user_id = ?').bind(user.id),
			env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
			env.DB.prepare("DELETE FROM rate_limits WHERE key LIKE ?").bind(`%:${user.id}`),
			env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
		]);

		logEvent('info', 'account_deleted', { userId: user.id });

		return json(
			{ ok: true },
			200,
			{ ...NO_STORE, 'set-cookie': clearedSessionCookie(request) },
		);
	} catch (error) {
		logEvent('error', 'account_delete_failed', {
			userId: user.id,
			error: error instanceof Error ? error.message : 'unknown',
		});
		return errorJson('Could not delete the account', 500);
	}
}

export async function handleExport(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	if (request.method.toUpperCase() !== 'GET') {
		return errorJson('Method not allowed', 405);
	}

	const [reminders, channels, deliveries] = await Promise.all([
		env.DB.prepare('SELECT * FROM reminders WHERE user_id = ? ORDER BY birth_month, birth_day')
			.bind(user.id)
			.all(),
		env.DB.prepare(
			`SELECT id, type, label, recipient, status, last_verified_at, last_error,
			        config_json, created_at, updated_at
			 FROM channels WHERE user_id = ? ORDER BY created_at`,
		)
			.bind(user.id)
			.all(),
		env.DB.prepare(
			`SELECT id, reminder_id, channel_id, local_date, status,
			        provider_message_id, error, attempted_at, sent_at
			 FROM deliveries WHERE user_id = ? ORDER BY attempted_at DESC LIMIT 1000`,
		)
			.bind(user.id)
			.all(),
	]);

	return json(
		{
			exportedAt: new Date().toISOString(),
			user: {
				id: user.id,
				email: user.email,
				name: user.name,
				timezone: user.timezone,
				sendHour: user.send_hour,
				createdAt: user.created_at,
			},
			reminders: reminders.results ?? [],
			channels: channels.results ?? [],
			deliveries: deliveries.results ?? [],
		},
		200,
		{
			...NO_STORE,
			'content-disposition': 'attachment; filename="birthdaybuzz-export.json"',
		},
	);
}
