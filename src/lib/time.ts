export interface LocalDateTime {
	/** YYYY-MM-DD in the target timezone. */
	date: string;
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
}

/**
 * Returns the wall-clock date/time for an instant in an IANA timezone.
 * Falls back to UTC if the stored timezone is invalid.
 */
export function getLocalDateTime(timeZone: string, instant: Date = new Date()): LocalDateTime {
	const format = (zone: string) =>
		new Intl.DateTimeFormat('en-US', {
			timeZone: zone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		}).formatToParts(instant);

	let parts: Intl.DateTimeFormatPart[];
	try {
		parts = format(timeZone);
	} catch {
		parts = format('UTC');
	}

	const values = new Map(parts.map((part) => [part.type, part.value]));
	const year = Number(values.get('year'));
	const month = Number(values.get('month'));
	const day = Number(values.get('day'));
	const hour = Number(values.get('hour'));
	const minute = Number(values.get('minute'));

	return {
		date: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
		year,
		month,
		day,
		hour,
		minute,
	};
}
