import Env from '../interfaces/env.interface';
import { rewrapAllChannelCredentials } from '../lib/channels';
import { secureCompare } from '../lib/crypto';
import { errorJson, json } from '../lib/http';
import { logEvent } from '../lib/log';

function bearerToken(request: Request): string {
	const header = request.headers.get('authorization') ?? '';
	const match = /^Bearer\s+(.+)$/i.exec(header);
	return match?.[1]?.trim() ?? '';
}

/**
 * One-off maintenance endpoint for key rotation. It rewrites channel
 * credentials under the current ENCRYPTION_KEY so ENCRYPTION_KEY_PREVIOUS can
 * be removed. Disabled entirely when ADMIN_TOKEN is not configured.
 */
export async function handleAdminRewrap(
	request: Request,
	env: Env,
): Promise<Response> {
	if (!env.ADMIN_TOKEN) return errorJson('Not found', 404);
	if (request.method.toUpperCase() !== 'POST') {
		return errorJson('Method not allowed', 405);
	}

	if (!secureCompare(bearerToken(request), env.ADMIN_TOKEN)) {
		logEvent('warn', 'admin_rewrap_unauthorized');
		return errorJson('Unauthorized', 401);
	}

	try {
		const summary = await rewrapAllChannelCredentials(env);
		return json({ ok: summary.failed === 0, ...summary });
	} catch (error) {
		logEvent('error', 'admin_rewrap_failed', {
			error: error instanceof Error ? error.message : 'unknown',
		});
		return errorJson('Could not rewrap credentials', 500);
	}
}
