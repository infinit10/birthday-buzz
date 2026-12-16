import Env from '../interfaces/env.interface';

export interface RateLimitResult {
	allowed: boolean;
	remaining: number;
}

/**
 * Fixed-window rate limit backed by D1. Small user counts make D1 an adequate
 * store; this is meant to stop runaway test sends, not to resist a botnet.
 */
export async function checkRateLimit(
	env: Env,
	key: string,
	limit: number,
	windowSeconds: number,
	now: Date = new Date(),
): Promise<RateLimitResult> {
	const nowIso = now.toISOString();
	const threshold = new Date(now.getTime() - windowSeconds * 1000).toISOString();

	await env.DB.prepare(
		`INSERT INTO rate_limits (key, count, window_start)
		 VALUES (?, 1, ?)
		 ON CONFLICT(key) DO UPDATE SET
		   count = CASE WHEN rate_limits.window_start < ? THEN 1 ELSE rate_limits.count + 1 END,
		   window_start = CASE WHEN rate_limits.window_start < ? THEN ? ELSE rate_limits.window_start END`,
	)
		.bind(key, nowIso, threshold, threshold, nowIso)
		.run();

	const row = await env.DB.prepare('SELECT count FROM rate_limits WHERE key = ?')
		.bind(key)
		.first<{ count: number }>();

	const count = row?.count ?? limit + 1;
	return {
		allowed: count <= limit,
		remaining: Math.max(0, limit - count),
	};
}
