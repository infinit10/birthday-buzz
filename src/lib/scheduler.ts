import Env from '../interfaces/env.interface';
import { UserRecord } from './auth';
import { ChannelRow, sendToChannel } from './channels';
import { newId, nowIso } from './db';
import { birthdayOutbound } from './messages';
import { getLocalDateTime } from './time';

interface ReminderRow {
	id: string;
	name: string;
	birth_month: number;
	birth_day: number;
	birth_year: number | null;
}

export interface ScheduleRunSummary {
	usersProcessed: number;
	sent: number;
	failed: number;
	skipped: number;
}

function truncateError(message: string | undefined): string {
	const text = message ?? 'Delivery failed';
	return text.length > 500 ? `${text.slice(0, 497)}...` : text;
}

const MAX_DELIVERY_ATTEMPTS = 3;

interface DeliveryRow {
	id: string;
	status: string;
	attempts: number;
}

async function processUser(
	env: Env,
	user: UserRecord,
	localDate: string,
	month: number,
	day: number,
	summary: ScheduleRunSummary,
): Promise<void> {
	const reminders = await env.DB.prepare(
		`SELECT id, name, birth_month, birth_day, birth_year FROM reminders
		 WHERE user_id = ? AND birth_month = ? AND birth_day = ?`,
	)
		.bind(user.id, month, day)
		.all<ReminderRow>();

	if (!reminders.results?.length) return;

	const channels = await env.DB.prepare(
		"SELECT * FROM channels WHERE user_id = ? AND status = 'active'",
	)
		.bind(user.id)
		.all<ChannelRow>();

	if (!channels.results?.length) return;

	for (const reminder of reminders.results) {
		for (const channel of channels.results) {
			const existing = await env.DB.prepare(
				`SELECT id, status, attempts FROM deliveries
				 WHERE reminder_id = ? AND channel_id = ? AND local_date = ?`,
			)
				.bind(reminder.id, channel.id, localDate)
				.first<DeliveryRow>();

			let deliveryId: string;

			if (existing) {
				// Retry only failures the provider considered transient. A
				// non-retryable failure marks the channel invalid, so it is no
				// longer selected here. Every other state is already final.
				if (
					existing.status !== 'failed' ||
					existing.attempts >= MAX_DELIVERY_ATTEMPTS
				) {
					summary.skipped += 1;
					continue;
				}

				const retried = await env.DB.prepare(
					`UPDATE deliveries
					 SET status = 'pending', attempts = attempts + 1, attempted_at = ?, error = NULL
					 WHERE id = ? AND status = 'failed' AND attempts = ?`,
				)
					.bind(nowIso(), existing.id, existing.attempts)
					.run();
				if (!retried.meta.changes) {
					summary.skipped += 1;
					continue;
				}
				deliveryId = existing.id;
			} else {
				deliveryId = newId();
				const inserted = await env.DB.prepare(
					`INSERT OR IGNORE INTO deliveries
					 (id, user_id, reminder_id, channel_id, local_date, status, attempts, attempted_at)
					 VALUES (?, ?, ?, ?, ?, 'pending', 1, ?)`,
				)
					.bind(deliveryId, user.id, reminder.id, channel.id, localDate, nowIso())
					.run();

				// Another overlapping run already handled this reminder/channel/day.
				if (!inserted.meta.changes) {
					summary.skipped += 1;
					continue;
				}
			}

			const result = await sendToChannel(
				env,
				channel,
				birthdayOutbound(
					{
						name: reminder.name,
						month: reminder.birth_month,
						day: reminder.birth_day,
						year: reminder.birth_year,
					},
					user.reminder_template,
				),
			);

			await env.DB.prepare(
				`UPDATE deliveries
				 SET status = ?, provider_message_id = ?, error = ?, sent_at = ?
				 WHERE id = ?`,
			)
				.bind(
					result.ok ? 'sent' : 'failed',
					result.providerMessageId ?? null,
					result.ok ? null : truncateError(result.error),
					result.ok ? nowIso() : null,
					deliveryId,
				)
				.run();

			if (result.ok) {
				summary.sent += 1;
				if (channel.last_error) {
					await env.DB.prepare(
						'UPDATE channels SET last_error = NULL, updated_at = ? WHERE id = ?',
					)
						.bind(nowIso(), channel.id)
						.run();
				}
			} else {
				summary.failed += 1;
				await env.DB.prepare(
					`UPDATE channels
					 SET status = ?, last_error = ?, updated_at = ?
					 WHERE id = ?`,
				)
					.bind(
						result.retryable === false ? 'invalid' : channel.status,
						truncateError(result.error),
						nowIso(),
						channel.id,
					)
					.run();
			}
		}
	}
}

/**
 * Scheduled entry point. Sends every birthday reminder that falls on the user's
 * local date, but only during their configured local send hour. Deliveries are
 * unique per reminder/channel/day, so repeated runs within that hour are safe.
 */
export async function sendScheduledReminders(
	env: Env,
	now: Date = new Date(),
): Promise<ScheduleRunSummary> {
	const summary: ScheduleRunSummary = { usersProcessed: 0, sent: 0, failed: 0, skipped: 0 };

	try {
		const users = await env.DB.prepare(
			`SELECT DISTINCT u.* FROM users u
			 JOIN channels c ON c.user_id = u.id AND c.status = 'active'
			 WHERE u.deleted_at IS NULL`,
		).all<UserRecord>();

		for (const user of users.results ?? []) {
			const local = getLocalDateTime(user.timezone, now);
			// Only send during the configured local hour. Catch-up logic would
			// deliver at arbitrary later hours (for example 22:30 for an 08:00
			// schedule) if the Worker missed earlier runs. The deliveries
			// uniqueness index keeps this to one message per day.
			if (local.hour !== user.send_hour) continue;

			summary.usersProcessed += 1;
			await processUser(env, user, local.date, local.month, local.day, summary);
		}
	} catch (error) {
		console.error(
			'Scheduled reminder run failed:',
			error instanceof Error ? error.message : error,
		);
	}

	return summary;
}
