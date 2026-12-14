import { describe, expect, it } from 'vitest';
import {
	isValidBirthday,
	isValidEmail,
	isValidSendHour,
	isValidTimezone,
	normalizePhoneE164,
} from '../src/lib/validate';

describe('validation helpers', () => {
	it('validates e-mail addresses', () => {
		expect(isValidEmail('someone@example.com')).toBe(true);
		expect(isValidEmail('not-an-email')).toBe(false);
	});

	it('validates IANA timezones', () => {
		expect(isValidTimezone('Asia/Kolkata')).toBe(true);
		expect(isValidTimezone('UTC')).toBe(true);
		expect(isValidTimezone('Mars/Olympus_Mons')).toBe(false);
	});

	it('validates send hours', () => {
		expect(isValidSendHour(0)).toBe(true);
		expect(isValidSendHour(23)).toBe(true);
		expect(isValidSendHour(24)).toBe(false);
		expect(isValidSendHour(7.5)).toBe(false);
	});

	it('validates birth dates including leap years', () => {
		expect(isValidBirthday(2, 29, 2024)).toBe(true);
		expect(isValidBirthday(2, 29, 2023)).toBe(false);
		expect(isValidBirthday(2, 29)).toBe(true);
		expect(isValidBirthday(4, 31)).toBe(false);
		expect(isValidBirthday(13, 1)).toBe(false);
	});

	it('normalises phone numbers to E.164', () => {
		expect(normalizePhoneE164('+1 (555) 123-4567')).toBe('+15551234567');
		expect(normalizePhoneE164('whatsapp:+919876543210')).toBe('+919876543210');
		expect(normalizePhoneE164('919876543210')).toBe('+919876543210');
		expect(normalizePhoneE164('123')).toBeNull();
	});
});
