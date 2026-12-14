import Env from '../interfaces/env.interface';
import { UserRecord } from '../lib/auth';
import { isValidSendHour, isValidTimezone } from '../lib/validate';
import { ServiceError } from './errors';

export interface Settings {
	timezone: string;
	sendHour: number;
}

export function readSettings(user: UserRecord): Settings {
	return { timezone: user.timezone, sendHour: user.send_hour };
}

export async function updateSettings(
	env: Env,
	userId: string,
	body: unknown,
): Promise<Settings> {
	if (body === null || body === undefined) {
		throw new ServiceError('Expected a JSON body');
	}

	const input = body as Record<string, unknown>;

	if (!isValidTimezone(input.timezone)) {
		throw new ServiceError('Enter a valid IANA timezone, e.g. Asia/Kolkata');
	}
	if (!isValidSendHour(input.sendHour)) {
		throw new ServiceError('Send hour must be an integer between 0 and 23');
	}

	await env.DB.prepare(
		'UPDATE users SET timezone = ?, send_hour = ?, updated_at = ? WHERE id = ?',
	)
		.bind(input.timezone, input.sendHour, new Date().toISOString(), userId)
		.run();

	return { timezone: input.timezone, sendHour: input.sendHour };
}
