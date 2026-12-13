import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

interface ReminderBody {
	reminder: {
		id: string;
		name: string;
		month: number;
		day: number;
		year: number | null;
		notes: string | null;
	};
}

describe('reminder CRUD', () => {
	it('creates, lists, updates and deletes a reminder', async () => {
		const user = await createUser('crud@example.com');
		const cookie = await createSessionCookie(user.id);

		const created = await worker.fetch(
			testRequest('/api/reminders', cookie, {
				method: 'POST',
				body: JSON.stringify({
					name: 'Ada Lovelace',
					month: 12,
					day: 10,
					year: 1990,
					notes: 'Analytical engine',
				}),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(created.status).toBe(201);
		const createdBody = (await created.json()) as ReminderBody;
		expect(createdBody.reminder).toMatchObject({
			name: 'Ada Lovelace',
			month: 12,
			day: 10,
			year: 1990,
			notes: 'Analytical engine',
		});

		const listed = await worker.fetch(
			testRequest('/api/reminders', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(listed.status).toBe(200);
		const listedBody = (await listed.json()) as { reminders: unknown[] };
		expect(listedBody.reminders).toHaveLength(1);

		const updated = await worker.fetch(
			testRequest(`/api/reminders/${createdBody.reminder.id}`, cookie, {
				method: 'PUT',
				body: JSON.stringify({ name: 'Ada Byron', month: 12, day: 11 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(updated.status).toBe(200);
		const updatedBody = (await updated.json()) as ReminderBody;
		expect(updatedBody.reminder.name).toBe('Ada Byron');
		expect(updatedBody.reminder.day).toBe(11);
		expect(updatedBody.reminder.year).toBeNull();

		const deleted = await worker.fetch(
			testRequest(`/api/reminders/${createdBody.reminder.id}`, cookie, { method: 'DELETE' }),
			testEnv,
			createExecutionContext(),
		);
		expect(deleted.status).toBe(200);

		const afterDelete = await worker.fetch(
			testRequest('/api/reminders', cookie),
			testEnv,
			createExecutionContext(),
		);
		const afterDeleteBody = (await afterDelete.json()) as { reminders: unknown[] };
		expect(afterDeleteBody.reminders).toHaveLength(0);
	});

	it('rejects invalid birthdays', async () => {
		const user = await createUser('invalid@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/reminders', cookie, {
				method: 'POST',
				body: JSON.stringify({ name: 'Bad Date', month: 2, day: 30 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error: 'That birthday is not a valid date' });
	});

	it('isolates reminders between tenants', async () => {
		const alice = await createUser('alice@example.com');
		const bob = await createUser('bob@example.com');
		const aliceCookie = await createSessionCookie(alice.id);
		const bobCookie = await createSessionCookie(bob.id);

		const created = await worker.fetch(
			testRequest('/api/reminders', aliceCookie, {
				method: 'POST',
				body: JSON.stringify({ name: 'Alice Friend', month: 3, day: 4 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		const createdBody = (await created.json()) as ReminderBody;

		const bobList = await worker.fetch(
			testRequest('/api/reminders', bobCookie),
			testEnv,
			createExecutionContext(),
		);
		const bobListBody = (await bobList.json()) as { reminders: unknown[] };
		expect(bobListBody.reminders).toHaveLength(0);

		const bobUpdate = await worker.fetch(
			testRequest(`/api/reminders/${createdBody.reminder.id}`, bobCookie, {
				method: 'PUT',
				body: JSON.stringify({ name: 'Hijacked', month: 1, day: 1 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(bobUpdate.status).toBe(404);

		const bobDelete = await worker.fetch(
			testRequest(`/api/reminders/${createdBody.reminder.id}`, bobCookie, {
				method: 'DELETE',
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(bobDelete.status).toBe(404);

		const aliceList = await worker.fetch(
			testRequest('/api/reminders', aliceCookie),
			testEnv,
			createExecutionContext(),
		);
		const aliceListBody = (await aliceList.json()) as { reminders: ReminderBody['reminder'][] };
		expect(aliceListBody.reminders[0].name).toBe('Alice Friend');
	});

	it('rejects cross-origin writes', async () => {
		const user = await createUser('csrf@example.com');
		const cookie = await createSessionCookie(user.id);

		const response = await worker.fetch(
			testRequest('/api/reminders', cookie, {
				method: 'POST',
				headers: { origin: 'https://evil.example.com' },
				body: JSON.stringify({ name: 'CSRF', month: 1, day: 1 }),
			}),
			testEnv,
			createExecutionContext(),
		);
		expect(response.status).toBe(403);
	});
});
