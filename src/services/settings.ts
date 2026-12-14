import Env from '../interfaces/env.interface';
import { UserRecord } from '../lib/auth';
import { MAX_TEMPLATE_LENGTH } from '../lib/messages';
import { isValidSendHour, isValidTimezone } from '../lib/validate';
import { ServiceError } from './errors';

export interface Settings {
	timezone: string;
	sendHour: number;
	template: string | null;
}

export function readSettings(user: UserRecord): Settings {
	return {
		timezone: user.timezone,
		sendHour: user.send_hour,
		template: user.reminder_template,
	};
}

function parseTemplate(value: unknown, current: string | null): string | null {
	if (value === undefined) return current;
	if (value === null) return null;
	if (typeof value !== 'string') {
		throw new ServiceError('Template must be text');
	}

	const trimmed = value.trim();
	if (trimmed.length > MAX_TEMPLATE_LENGTH) {
		throw new ServiceError(`Template must be at most ${MAX_TEMPLATE_LENGTH} characters`);
	}
	return trimmed || null;
}

export async function updateSettings(
	env: Env,
	user: UserRecord,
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

	const template = parseTemplate(input.template, user.reminder_template);

	await env.DB.prepare(
		`UPDATE users
		 SET timezone = ?, send_hour = ?, reminder_template = ?, updated_at = ?
		 WHERE id = ?`,
	)
		.bind(input.timezone, input.sendHour, template, new Date().toISOString(), user.id)
		.run();

	return { timezone: input.timezone, sendHour: input.sendHour, template };
}
