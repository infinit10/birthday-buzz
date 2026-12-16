import Env from '../interfaces/env.interface';
import { newId, nowIso } from '../lib/db';
import { isValidBirthday, trimmedString } from '../lib/validate';
import { ServiceError } from './errors';

export interface ReminderRow {
	id: string;
	name: string;
	birth_month: number;
	birth_day: number;
	birth_year: number | null;
	notes: string | null;
	created_at: string;
	updated_at: string;
}

export interface Reminder {
	id: string;
	name: string;
	month: number;
	day: number;
	year: number | null;
	notes: string | null;
	createdAt: string;
	updatedAt: string;
}

interface ReminderInput {
	name: string;
	month: number;
	day: number;
	year: number | null;
	notes: string | null;
}

type ParseResult = { ok: true; value: ReminderInput } | { ok: false; error: string };

function toNumber(value: unknown): number | null {
	if (typeof value === 'number') return value;
	if (typeof value === 'string' && value.trim() !== '') {
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}
	return null;
}

function parseReminderInput(body: unknown): ParseResult {
	if (typeof body !== 'object' || body === null) {
		return { ok: false, error: 'Expected a JSON object' };
	}

	const record = body as Record<string, unknown>;
	const name = trimmedString(record.name, 100);
	if (!name) return { ok: false, error: 'Name is required (max 100 characters)' };

	const month = toNumber(record.month);
	const day = toNumber(record.day);
	if (month === null || day === null) {
		return { ok: false, error: 'Month and day are required' };
	}

	const year = record.year === undefined || record.year === null || record.year === ''
		? null
		: toNumber(record.year);

	if (!isValidBirthday(month, day, year ?? undefined)) {
		return { ok: false, error: 'That birthday is not a valid date' };
	}

	let notes: string | null = null;
	if (record.notes !== undefined && record.notes !== null && record.notes !== '') {
		const trimmed = trimmedString(record.notes, 500);
		if (!trimmed) return { ok: false, error: 'Notes must be at most 500 characters' };
		notes = trimmed;
	}

	return {
		ok: true,
		value: {
			name,
			month,
			day,
			year: typeof year === 'number' ? Math.trunc(year) : null,
			notes,
		},
	};
}

export function serializeReminder(row: ReminderRow): Reminder {
	return {
		id: row.id,
		name: row.name,
		month: row.birth_month,
		day: row.birth_day,
		year: row.birth_year,
		notes: row.notes,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	};
}

function findReminder(env: Env, userId: string, id: string): Promise<ReminderRow | null> {
	return env.DB.prepare('SELECT * FROM reminders WHERE id = ? AND user_id = ?')
		.bind(id, userId)
		.first<ReminderRow>();
}

export async function listReminders(env: Env, userId: string): Promise<Reminder[]> {
	const rows = await env.DB.prepare(
		`SELECT * FROM reminders
		 WHERE user_id = ?
		 ORDER BY birth_month, birth_day, name`,
	)
		.bind(userId)
		.all<ReminderRow>();

	return (rows.results ?? []).map(serializeReminder);
}

export async function createReminder(
	env: Env,
	userId: string,
	body: unknown,
): Promise<Reminder | null> {
	if (body === null || body === undefined) {
		throw new ServiceError('Expected a JSON body');
	}

	const parsed = parseReminderInput(body);
	if (!parsed.ok) throw new ServiceError(parsed.error);

	const id = newId();
	const now = nowIso();
	const input = parsed.value;
	await env.DB.prepare(
		`INSERT INTO reminders
		 (id, user_id, name, birth_month, birth_day, birth_year, notes, created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
	)
		.bind(
			id,
			userId,
			input.name,
			input.month,
			input.day,
			input.year,
			input.notes,
			now,
			now,
		)
		.run();

	const row = await findReminder(env, userId, id);
	return row ? serializeReminder(row) : null;
}

export async function updateReminder(
	env: Env,
	userId: string,
	id: string,
	body: unknown,
): Promise<Reminder | null> {
	if (body === null || body === undefined) {
		throw new ServiceError('Expected a JSON body');
	}

	const parsed = parseReminderInput(body);
	if (!parsed.ok) throw new ServiceError(parsed.error);

	const input = parsed.value;
	const result = await env.DB.prepare(
		`UPDATE reminders
		 SET name = ?, birth_month = ?, birth_day = ?,
		     birth_year = ?, notes = ?, updated_at = ?
		 WHERE id = ? AND user_id = ?`,
	)
		.bind(
			input.name,
			input.month,
			input.day,
			input.year,
			input.notes,
			nowIso(),
			id,
			userId,
		)
		.run();

	if (!result.meta.changes) throw new ServiceError('Reminder not found', 404);

	const row = await findReminder(env, userId, id);
	return row ? serializeReminder(row) : null;
}

export async function deleteReminder(
	env: Env,
	userId: string,
	id: string,
): Promise<void> {
	const result = await env.DB.prepare(
		'DELETE FROM reminders WHERE id = ? AND user_id = ?',
	)
		.bind(id, userId)
		.run();

	if (!result.meta.changes) throw new ServiceError('Reminder not found', 404);
}
