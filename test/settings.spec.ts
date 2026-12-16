import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import worker from '../src/index';
import type Env from '../src/interfaces/env.interface';
import { DEFAULT_REMINDER_TEMPLATE } from '../src/lib/messages';
import { createSessionCookie, createUser, testRequest } from './helpers';

const testEnv = env as unknown as Env;

function putSettings(cookie: string, body: unknown) {
	return worker.fetch(
		testRequest('/api/settings', cookie, {
			method: 'PUT',
			body: JSON.stringify(body),
		}),
		testEnv,
		createExecutionContext(),
	);
}

describe('settings API', () => {
	it('returns and updates the timezone, send hour and template', async () => {
		const user = await createUser('settings@example.com');
		const cookie = await createSessionCookie(user.id);

		const initial = await worker.fetch(
			testRequest('/api/settings', cookie),
			testEnv,
			createExecutionContext(),
		);
		expect(initial.status).toBe(200);
		expect(await initial.json()).toEqual({
			settings: { timezone: 'UTC', sendHour: 8, template: null },
			defaultTemplate: DEFAULT_REMINDER_TEMPLATE,
		});

		const updated = await putSettings(cookie, {
			timezone: 'Asia/Kolkata',
			sendHour: 21,
			template: "Hey! It's {name}'s birthday on {month} {day}.",
		});
		expect(updated.status).toBe(200);
		expect(await updated.json()).toEqual({
			settings: {
				timezone: 'Asia/Kolkata',
				sendHour: 21,
				template: "Hey! It's {name}'s birthday on {month} {day}.",
			},
			defaultTemplate: DEFAULT_REMINDER_TEMPLATE,
		});

		const row = await env.DB.prepare(
			'SELECT timezone, send_hour, reminder_template FROM users WHERE id = ?',
		)
			.bind(user.id)
			.first<{ timezone: string; send_hour: number; reminder_template: string | null }>();
		expect(row).toEqual({
			timezone: 'Asia/Kolkata',
			send_hour: 21,
			reminder_template: "Hey! It's {name}'s birthday on {month} {day}.",
		});
	});

	it('keeps the existing template when the field is omitted', async () => {
		const user = await createUser('keep-template@example.com');
		const cookie = await createSessionCookie(user.id);

		await putSettings(cookie, {
			timezone: 'UTC',
			sendHour: 8,
			template: 'Custom {name}',
		});

		const response = await putSettings(cookie, {
			timezone: 'Europe/London',
			sendHour: 7,
		});
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			settings: { timezone: 'Europe/London', sendHour: 7, template: 'Custom {name}' },
		});
	});

	it('clears the template when it is empty or null', async () => {
		const user = await createUser('clear-template@example.com');
		const cookie = await createSessionCookie(user.id);

		await putSettings(cookie, {
			timezone: 'UTC',
			sendHour: 8,
			template: 'Custom {name}',
		});

		const cleared = await putSettings(cookie, {
			timezone: 'UTC',
			sendHour: 8,
			template: '   ',
		});
		expect(cleared.status).toBe(200);
		expect(await cleared.json()).toMatchObject({
			settings: { template: null },
		});
	});

	it('rejects invalid timezones, hours and oversized templates', async () => {
		const user = await createUser('bad-settings@example.com');
		const cookie = await createSessionCookie(user.id);

		const badTimezone = await putSettings(cookie, {
			timezone: 'Not/AZone',
			sendHour: 8,
		});
		expect(badTimezone.status).toBe(400);

		const badHour = await putSettings(cookie, {
			timezone: 'UTC',
			sendHour: 24,
		});
		expect(badHour.status).toBe(400);

		const longTemplate = await putSettings(cookie, {
			timezone: 'UTC',
			sendHour: 8,
			template: 'x'.repeat(1001),
		});
		expect(longTemplate.status).toBe(400);
	});
});
