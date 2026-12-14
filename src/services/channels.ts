import Env from '../interfaces/env.interface';
import {
	ChannelRow,
	PublicChannel,
	defaultChannelLabel,
	encryptCredentials,
	normalizeRecipient,
	parseCredentials,
	serializeChannel,
	sendToChannel,
	validateChannelType,
} from '../lib/channels';
import { newId, nowIso } from '../lib/db';
import { testOutbound } from '../lib/messages';
import { isRecord, trimmedString } from '../lib/validate';
import { getProvider } from '../providers';
import { DiscoveredChat, discoverTelegramChats } from '../providers/telegram';
import { metaConfigFrom } from '../providers/meta';
import { twilioConfigFrom } from '../providers/twilio';
import { ServiceError } from './errors';

const MAX_CHANNELS_PER_USER = 5;

async function getChannel(env: Env, userId: string, id: string): Promise<ChannelRow | null> {
	return env.DB.prepare('SELECT * FROM channels WHERE id = ? AND user_id = ?')
		.bind(id, userId)
		.first<ChannelRow>();
}

export async function listChannels(env: Env, userId: string): Promise<PublicChannel[]> {
	const rows = await env.DB.prepare(
		'SELECT * FROM channels WHERE user_id = ? ORDER BY created_at',
	)
		.bind(userId)
		.all<ChannelRow>();

	return (rows.results ?? []).map(serializeChannel);
}

export async function discoverChats(body: unknown): Promise<DiscoveredChat[]> {
	if (body === null || body === undefined) {
		throw new ServiceError('Expected a JSON body');
	}

	const input = body as Record<string, unknown>;
	const botToken = trimmedString(input.botToken, 200);
	if (!botToken) throw new ServiceError('Bot token is required');

	const result = await discoverTelegramChats(botToken);
	if (!result.ok) {
		throw new ServiceError(result.error ?? 'Could not discover chats');
	}

	return result.chats;
}

export async function connectChannel(
	env: Env,
	userId: string,
	body: unknown,
): Promise<PublicChannel | null> {
	if (body === null || body === undefined) {
		throw new ServiceError('Expected a JSON body');
	}

	const input = body as Record<string, unknown>;

	if (!validateChannelType(input.type)) {
		throw new ServiceError('Unsupported channel type');
	}
	const type = input.type;

	const provider = getProvider(type);
	if (!provider) throw new ServiceError('This channel type is not available yet');

	const credentialsResult = parseCredentials(type, input.credentials);
	if (!credentialsResult.ok) throw new ServiceError(credentialsResult.error);

	const recipientResult = normalizeRecipient(type, input.recipient);
	if (!recipientResult.ok) throw new ServiceError(recipientResult.error);

	const label = trimmedString(input.label, 60) ?? defaultChannelLabel(type);
	const config =
		type === 'whatsapp_twilio'
			? twilioConfigFrom(input.config)
			: type === 'whatsapp_meta'
				? metaConfigFrom(input.config)
				: isRecord(input.config)
					? input.config
					: {};

	const validation = await provider.validate(credentialsResult.credentials, config);
	if (!validation.ok) {
		throw new ServiceError(validation.error ?? 'These credentials could not be verified');
	}

	const count = await env.DB.prepare(
		'SELECT COUNT(*) AS count FROM channels WHERE user_id = ?',
	)
		.bind(userId)
		.first<{ count: number }>();
	if ((count?.count ?? 0) >= MAX_CHANNELS_PER_USER) {
		throw new ServiceError(`You can connect at most ${MAX_CHANNELS_PER_USER} channels`);
	}

	const id = newId();
	const encrypted = await encryptCredentials(env, credentialsResult.credentials, {
		id,
		user_id: userId,
		type,
		recipient: recipientResult.recipient,
	});
	const now = nowIso();

	try {
		await env.DB.prepare(
			`INSERT INTO channels
			 (id, user_id, type, label, recipient, credentials_enc, config_json, status, last_verified_at, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
		)
			.bind(
				id,
				userId,
				type,
				label,
				recipientResult.recipient,
				encrypted,
				JSON.stringify(config),
				now,
				now,
				now,
			)
			.run();
	} catch (error) {
		if (error instanceof Error && /unique/i.test(error.message)) {
			throw new ServiceError('This recipient is already connected', 409);
		}
		throw error;
	}

	const row = await getChannel(env, userId, id);
	return row ? serializeChannel(row) : null;
}

export async function testChannel(
	env: Env,
	userId: string,
	id: string,
): Promise<{ ok: boolean; error?: string }> {
	const row = await getChannel(env, userId, id);
	if (!row) throw new ServiceError('Channel not found', 404);

	const result = await sendToChannel(env, row, testOutbound());
	await env.DB.prepare(
		`UPDATE channels
		 SET status = ?, last_error = ?, last_verified_at = ?, updated_at = ?
		 WHERE id = ? AND user_id = ?`,
	)
		.bind(
			result.ok ? 'active' : result.retryable === false ? 'invalid' : row.status,
			result.ok ? null : result.error ?? 'Test message failed',
			result.ok ? nowIso() : row.last_verified_at,
			nowIso(),
			row.id,
			userId,
		)
		.run();

	return { ok: result.ok, error: result.error };
}

export async function removeChannel(
	env: Env,
	userId: string,
	id: string,
): Promise<void> {
	const result = await env.DB.prepare(
		'DELETE FROM channels WHERE id = ? AND user_id = ?',
	)
		.bind(id, userId)
		.run();

	if (!result.meta.changes) throw new ServiceError('Channel not found', 404);
}
