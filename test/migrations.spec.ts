import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';

describe('database migrations', () => {
	it('creates the multi-tenant tables', async () => {
		const result = await env.DB.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
		).all<{ name: string }>();

		const tables = result.results.map((row) => row.name);
		expect(tables).toEqual(
			expect.arrayContaining([
				'channels',
				'deliveries',
				'oauth_accounts',
				'rate_limits',
				'reminders',
				'sessions',
				'users',
			]),
		);
	});

	it('tracks delivery attempts for retry accounting', async () => {
		const columns = await env.DB.prepare('PRAGMA table_info(deliveries)').all<{
			name: string;
		}>();
		expect(columns.results.map((column) => column.name)).toContain('attempts');
	});

	it('enforces one delivery per reminder/channel/day', async () => {
		await env.DB.prepare(
			"INSERT INTO users (id, email) VALUES ('u1', 'one@example.com')",
		).run();
		await env.DB.prepare(
			"INSERT INTO reminders (id, user_id, name, birth_month, birth_day) VALUES ('r1', 'u1', 'Ada', 12, 10)",
		).run();
		await env.DB.prepare(
			"INSERT INTO channels (id, user_id, type, label, recipient) VALUES ('c1', 'u1', 'telegram', 'Telegram', '123')",
		).run();

		const insert = () =>
			env.DB.prepare(
				"INSERT INTO deliveries (id, user_id, reminder_id, channel_id, local_date, status) VALUES (?, 'u1', 'r1', 'c1', '2026-12-10', 'sent')",
			).bind(crypto.randomUUID()).run();

		await insert();
		await expect(insert()).rejects.toThrow();
	});
});
