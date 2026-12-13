const SENSITIVE_KEY = /token|secret|password|authorization|cookie|credential|encryption/i;

function redactValue(value: unknown, depth = 0): unknown {
	if (depth > 4) return '[truncated]';
	if (Array.isArray(value)) return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
	if (value && typeof value === 'object') {
		const result: Record<string, unknown> = {};
		for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
			result[key] = SENSITIVE_KEY.test(key) ? '[redacted]' : redactValue(item, depth + 1);
		}
		return result;
	}
	if (typeof value === 'string') {
		return value.length > 500 ? `${value.slice(0, 497)}...` : value;
	}
	return value;
}

/** Emits one JSON log line with sensitive fields removed. */
export function logEvent(
	level: 'info' | 'warn' | 'error',
	event: string,
	fields: Record<string, unknown> = {},
): void {
	const line = JSON.stringify({
		level,
		event,
		time: new Date().toISOString(),
		...((redactValue(fields) as Record<string, unknown>) ?? {}),
	});
	if (level === 'error') console.error(line);
	else if (level === 'warn') console.warn(line);
	else console.log(line);
}
