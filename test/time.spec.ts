import { describe, expect, it } from 'vitest';
import { getLocalDateTime } from '../src/lib/time';

describe('timezone helpers', () => {
	it('returns UTC date and time', () => {
		const local = getLocalDateTime('UTC', new Date('2026-12-10T08:05:00Z'));
		expect(local).toMatchObject({
			date: '2026-12-10',
			year: 2026,
			month: 12,
			day: 10,
			hour: 8,
			minute: 5,
		});
	});

	it('uses the local date in Asia/Kolkata', () => {
		const local = getLocalDateTime('Asia/Kolkata', new Date('2026-12-10T20:00:00Z'));
		expect(local.date).toBe('2026-12-11');
		expect(local.hour).toBe(1);
	});

	it('handles US daylight-saving transitions', () => {
		const before = getLocalDateTime('America/New_York', new Date('2026-03-08T06:30:00Z'));
		expect(before.hour).toBe(1);
		expect(before.minute).toBe(30);

		const after = getLocalDateTime('America/New_York', new Date('2026-03-08T07:30:00Z'));
		expect(after.hour).toBe(3);
		expect(after.minute).toBe(30);
	});

	it('falls back to UTC for an invalid timezone', () => {
		const local = getLocalDateTime('Mars/Olympus_Mons', new Date('2026-12-10T08:05:00Z'));
		expect(local.date).toBe('2026-12-10');
		expect(local.hour).toBe(8);
	});
});
