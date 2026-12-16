import Env from '../interfaces/env.interface';
import { UserRecord } from '../lib/auth';
import { logEvent } from '../lib/log';
import { ServiceError } from './errors';

export interface AccountExport {
	exportedAt: string;
	user: {
		id: string;
		email: string;
		name: string | null;
		timezone: string;
		sendHour: number;
		reminderTemplate: string | null;
		createdAt: string;
	};
	reminders: unknown[];
	channels: unknown[];
	deliveries: unknown[];
}

export async function deleteAccount(env: Env, userId: string): Promise<void> {
	try {
		// D1 foreign keys are not always enforced, so clean up explicitly.
		await env.DB.batch([
			env.DB.prepare('DELETE FROM deliveries WHERE user_id = ?').bind(userId),
			env.DB.prepare('DELETE FROM channels WHERE user_id = ?').bind(userId),
			env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(userId),
			env.DB.prepare('DELETE FROM oauth_accounts WHERE user_id = ?').bind(userId),
			env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
			env.DB.prepare("DELETE FROM rate_limits WHERE key LIKE ?").bind(`%:${userId}`),
			env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
		]);

		logEvent('info', 'account_deleted', { userId });
	} catch (error) {
		logEvent('error', 'account_delete_failed', {
			userId,
			error: error instanceof Error ? error.message : 'unknown',
		});
		throw new ServiceError('Could not delete the account', 500);
	}
}

export async function exportAccount(env: Env, user: UserRecord): Promise<AccountExport> {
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

	return {
		exportedAt: new Date().toISOString(),
		user: {
			id: user.id,
			email: user.email,
			name: user.name,
			timezone: user.timezone,
			sendHour: user.send_hour,
			reminderTemplate: user.reminder_template,
			createdAt: user.created_at,
		},
		reminders: reminders.results ?? [],
		channels: channels.results ?? [],
		deliveries: deliveries.results ?? [],
	};
}
