const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[1-9]\d{7,14}$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function trimmedString(value: unknown, maxLength = 200): string | null {
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > maxLength) return null;
	return trimmed;
}

export function isValidEmail(value: unknown): value is string {
	return typeof value === 'string' && value.length <= 254 && EMAIL_RE.test(value);
}

export function isValidTimezone(value: unknown): value is string {
	if (typeof value !== 'string' || !value) return false;
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

export function isValidSendHour(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 23;
}

export function daysInMonth(month: number, year?: number): number {
	if (month === 2) {
		const leap = year ? (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 : true;
		return leap ? 29 : 28;
	}
	return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function isValidBirthday(month: unknown, day: unknown, year?: unknown): boolean {
	if (
		typeof month !== 'number' ||
		typeof day !== 'number' ||
		!Number.isInteger(month) ||
		!Number.isInteger(day) ||
		month < 1 ||
		month > 12 ||
		day < 1
	) {
		return false;
	}

	if (year !== undefined && year !== null) {
		if (typeof year !== 'number' || !Number.isInteger(year)) return false;
		const currentYear = new Date().getUTCFullYear();
		if (year < 1900 || year > currentYear) return false;
	}

	return day <= daysInMonth(month, typeof year === 'number' ? year : undefined);
}

/**
 * Normalises a phone number to E.164. Accepts an optional `whatsapp:` prefix
 * (used by Twilio) and strips spaces, dashes and parentheses.
 */
export function normalizePhoneE164(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const stripped = value.trim().replace(/^whatsapp:/i, '').replace(/[\s()-]/g, '');
	if (!PHONE_RE.test(stripped)) return null;
	return stripped.startsWith('+') ? stripped : `+${stripped}`;
}

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
	if (!value) return fallback;
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
}
