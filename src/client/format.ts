/**
 * Pure formatting helpers used by the dashboard client. Kept free of DOM
 * access so they can be unit tested without a browser.
 */

export const MONTHS = [
	'',
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
] as const;

export const MONTHS_SHORT = [
	'',
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec',
] as const;

export interface Reminder {
	month: number;
	day: number;
	year: number | null;
}

export function dateLabel(reminder: Reminder): string {
	const base = `${MONTHS[reminder.month] ?? ''} ${reminder.day}`.trim();
	return reminder.year ? `${base}, ${reminder.year}` : base;
}

export function pad2(value: number): string {
	return String(value).padStart(2, '0');
}

export interface NextSend {
	date: string;
	hour: number;
	name: string;
}

export function formatNextSend(next: NextSend | null): string {
	if (!next) return 'No upcoming birthdays';
	const parts = next.date.split('-').map(Number);
	const month = MONTHS_SHORT[parts[1] ?? 0] ?? '';
	return `${month} ${parts[2]}, ${pad2(next.hour)}:00 · ${next.name}`;
}

export interface LastSentOptions {
	iso: string | null;
	timezone: string;
	locale?: string;
}

export function formatLastSent({ iso, timezone, locale }: LastSentOptions): string {
	if (!iso) return 'Not yet';
	const sentAt = new Date(iso);
	if (Number.isNaN(sentAt.getTime())) return 'Not yet';
	try {
		return new Intl.DateTimeFormat(locale, {
			timeZone: timezone,
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		}).format(sentAt);
	} catch {
		return sentAt.toLocaleString(locale);
	}
}
