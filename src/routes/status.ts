import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { errorJson, json } from '../lib/http';
import { getLocalDateTime } from '../lib/time';
import { daysInMonth } from '../lib/validate';

const NO_STORE = { 'cache-control': 'no-store' };

interface ReminderLite {
	name: string;
	birth_month: number;
	birth_day: number;
}

interface NextSend {
	/** Local calendar date in the user's timezone, YYYY-MM-DD. */
	date: string;
	/** Local send hour, 0–23. */
	hour: number;
	/** Name of the soonest birthday. */
	name: string;
}

export interface DashboardStatus {
	active: boolean;
	hasReminders: boolean;
	hasActiveChannel: boolean;
	lastSentAt: string | null;
	nextSend: NextSend | null;
}

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

/**
 * Finds the soonest reminder that will be due. Dates are compared as
 * wall-clock values in the user's timezone, so DST changes do not affect the
 * ordering. Feb 29 searches forward until the next leap year.
 */
function nextLocalSend(
	reminders: ReminderLite[],
	timezone: string,
	sendHour: number,
	now: Date,
): NextSend | null {
	const local = getLocalDateTime(timezone, now);
	const nowScalar = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);

	let best: { scalar: number; reminder: ReminderLite } | null = null;

	for (const reminder of reminders) {
		for (let year = local.year; year <= local.year + 8; year += 1) {
			if (reminder.birth_day > daysInMonth(reminder.birth_month, year)) continue;

			const scalar = Date.UTC(
				year,
				reminder.birth_month - 1,
				reminder.birth_day,
				sendHour,
				0,
			);

			// Today's send hour has already passed, so look at next year.
			if (scalar <= nowScalar) continue;

			if (!best || scalar < best.scalar) {
				best = { scalar, reminder };
			}
			break;
		}
	}

	if (!best) return null;

	const date = new Date(best.scalar);
	return {
		date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
		hour: sendHour,
		name: best.reminder.name,
	};
}

async function getDashboardStatus(
	env: Env,
	user: { id: string; timezone: string; send_hour: number },
	now: Date = new Date(),
): Promise<DashboardStatus> {
	const [reminders, channels, lastDelivery] = await Promise.all([
		env.DB.prepare(
			'SELECT name, birth_month, birth_day FROM reminders WHERE user_id = ?',
		)
			.bind(user.id)
			.all<ReminderLite>(),
		env.DB.prepare(
			"SELECT COUNT(*) AS count FROM channels WHERE user_id = ? AND status = 'active'",
		)
			.bind(user.id)
			.first<{ count: number }>(),
		env.DB.prepare(
			`SELECT sent_at FROM deliveries
			 WHERE user_id = ? AND status = 'sent' AND sent_at IS NOT NULL
			 ORDER BY sent_at DESC LIMIT 1`,
		)
			.bind(user.id)
			.first<{ sent_at: string }>(),
	]);

	const reminderRows = reminders.results ?? [];
	const hasReminders = reminderRows.length > 0;
	const hasActiveChannel = (channels?.count ?? 0) > 0;

	return {
		active: hasReminders && hasActiveChannel,
		hasReminders,
		hasActiveChannel,
		lastSentAt: lastDelivery?.sent_at ?? null,
		nextSend: nextLocalSend(reminderRows, user.timezone, user.send_hour, now),
	};
}

export async function handleStatus(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	if (request.method.toUpperCase() !== 'GET') {
		return errorJson('Method not allowed', 405);
	}

	return json({ status: await getDashboardStatus(env, user) }, 200, NO_STORE);
}
