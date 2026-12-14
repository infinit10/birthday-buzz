import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import { newId, nowIso } from '../lib/db';
import { errorJson, guardSameOrigin, json, readJson } from '../lib/http';
import {
	isValidBirthday,
	trimmedString,
} from '../lib/validate';

interface ReminderRow {
	id: string;
	name: string;
	birth_month: number;
	birth_day: number;
	birth_year: number | null;
	notes: string | null;
	created_at: string;
	updated_at: string;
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

function serializeReminder(row: ReminderRow) {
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

const NO_STORE = { 'cache-control': 'no-store' };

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
			const rows = await env.DB.prepare(
				`SELECT * FROM reminders
				 WHERE user_id = ?
				 ORDER BY birth_month, birth_day, name`,
			)
				.bind(user.id)
				.all<ReminderRow>();

			return json({ reminders: (rows.results ?? []).map(serializeReminder) }, 200, NO_STORE);
		}

		if (url.pathname === '/api/reminders' && method === 'POST') {
			const body = await readJson<unknown>(request);
			if (!body) return errorJson('Expected a JSON body');

			const parsed = parseReminderInput(body);
			if (!parsed.ok) return errorJson(parsed.error);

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
					user.id,
					input.name,
					input.month,
					input.day,
					input.year,
					input.notes,
					now,
					now,
				)
				.run();

			const row = await env.DB.prepare('SELECT * FROM reminders WHERE id = ? AND user_id = ?')
				.bind(id, user.id)
				.first<ReminderRow>();

			return json({ reminder: row ? serializeReminder(row) : null }, 201, NO_STORE);
		}

		if (detailMatch) {
			const id = decodeURIComponent(detailMatch[1]);

			if (method === 'PUT') {
				const body = await readJson<unknown>(request);
				if (!body) return errorJson('Expected a JSON body');

				const parsed = parseReminderInput(body);
				if (!parsed.ok) return errorJson(parsed.error);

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
						user.id,
					)
					.run();

				if (!result.meta.changes) return errorJson('Reminder not found', 404);

				const row = await env.DB.prepare('SELECT * FROM reminders WHERE id = ? AND user_id = ?')
					.bind(id, user.id)
					.first<ReminderRow>();

				return json({ reminder: row ? serializeReminder(row) : null }, 200, NO_STORE);
			}

			if (method === 'DELETE') {
				const result = await env.DB.prepare(
					'DELETE FROM reminders WHERE id = ? AND user_id = ?',
				)
					.bind(id, user.id)
					.run();

				if (!result.meta.changes) return errorJson('Reminder not found', 404);
				return json({ ok: true }, 200, NO_STORE);
			}
		}

		return errorJson('Not found', 404);
	} catch (error) {
		console.error('Reminder API error:', error instanceof Error ? error.message : error);
		return errorJson('Something went wrong', 500);
	}
}
