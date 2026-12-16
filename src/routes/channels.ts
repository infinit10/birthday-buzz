import Env from '../interfaces/env.interface';
import { getSessionUser } from '../lib/auth';
import {
	ChannelRow,
	defaultChannelLabel,
	encryptCredentials,
	normalizeRecipient,
	parseCredentials,
	serializeChannel,
	sendToChannel,
	validateChannelType,
} from '../lib/channels';
import { newId, nowIso } from '../lib/db';
import { errorJson, guardSameOrigin, json, readJson } from '../lib/http';
import { testOutbound } from '../lib/messages';
import { checkRateLimit } from '../lib/rateLimit';
import { isRecord, trimmedString } from '../lib/validate';
import { getProvider } from '../providers';
import { discoverTelegramChats } from '../providers/telegram';
import { metaConfigFrom } from '../providers/meta';
import { twilioConfigFrom } from '../providers/twilio';

const NO_STORE = { 'cache-control': 'no-store' };
const MAX_CHANNELS_PER_USER = 5;

async function enforceRateLimit(
	env: Env,
	userId: string,
	action: string,
	limit: number,
	windowSeconds: number,
): Promise<Response | null> {
	const result = await checkRateLimit(env, `${action}:${userId}`, limit, windowSeconds);
	if (result.allowed) return null;
	return errorJson('Too many attempts. Please wait a few minutes and try again.', 429);
}

async function getChannel(env: Env, userId: string, id: string): Promise<ChannelRow | null> {
	return env.DB.prepare('SELECT * FROM channels WHERE id = ? AND user_id = ?')
		.bind(id, userId)
		.first<ChannelRow>();
}

export async function handleChannels(request: Request, env: Env): Promise<Response> {
	const user = await getSessionUser(env, request);
	if (!user) return errorJson('Not signed in', 401);

	const originError = guardSameOrigin(request, env.APP_BASE_URL);
	if (originError) return originError;

	const url = new URL(request.url);
	const method = request.method.toUpperCase();

	try {
		if (url.pathname === '/api/channels' && method === 'GET') {
			const rows = await env.DB.prepare(
				'SELECT * FROM channels WHERE user_id = ? ORDER BY created_at',
			)
				.bind(user.id)
				.all<ChannelRow>();

			return json({ channels: (rows.results ?? []).map(serializeChannel) }, 200, NO_STORE);
		}

		if (url.pathname === '/api/channels/telegram/discover' && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'discover', 10, 600);
			if (limited) return limited;

			const body = await readJson<Record<string, unknown>>(request);
			if (!body) return errorJson('Expected a JSON body');

			const botToken = trimmedString(body.botToken, 200);
			if (!botToken) return errorJson('Bot token is required');

			const result = await discoverTelegramChats(botToken);
			if (!result.ok) return errorJson(result.error ?? 'Could not discover chats');

			return json({ chats: result.chats }, 200, NO_STORE);
		}

		if (url.pathname === '/api/channels' && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'connect', 10, 3600);
			if (limited) return limited;

			const body = await readJson<Record<string, unknown>>(request);
			if (!body) return errorJson('Expected a JSON body');

			if (!validateChannelType(body.type)) return errorJson('Unsupported channel type');
			const type = body.type;

			const provider = getProvider(type);
			if (!provider) return errorJson('This channel type is not available yet');

			const credentialsResult = parseCredentials(type, body.credentials);
			if (!credentialsResult.ok) return errorJson(credentialsResult.error);

			const recipientResult = normalizeRecipient(type, body.recipient);
			if (!recipientResult.ok) return errorJson(recipientResult.error);

			const label = trimmedString(body.label, 60) ?? defaultChannelLabel(type);
			const config =
				type === 'whatsapp_twilio'
					? twilioConfigFrom(body.config)
					: type === 'whatsapp_meta'
						? metaConfigFrom(body.config)
						: isRecord(body.config)
							? body.config
							: {};

			const validation = await provider.validate(credentialsResult.credentials, config);
			if (!validation.ok) {
				return errorJson(validation.error ?? 'These credentials could not be verified');
			}

			const count = await env.DB.prepare(
				'SELECT COUNT(*) AS count FROM channels WHERE user_id = ?',
			)
				.bind(user.id)
				.first<{ count: number }>();
			if ((count?.count ?? 0) >= MAX_CHANNELS_PER_USER) {
				return errorJson(`You can connect at most ${MAX_CHANNELS_PER_USER} channels`);
			}

			const id = newId();
			const encrypted = await encryptCredentials(env, credentialsResult.credentials, {
				id,
				user_id: user.id,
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
						user.id,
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
					return errorJson('This recipient is already connected', 409);
				}
				throw error;
			}

			const row = await getChannel(env, user.id, id);
			return json({ channel: row ? serializeChannel(row) : null }, 201, NO_STORE);
		}

		const testMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/test$/);
		if (testMatch && method === 'POST') {
			const limited = await enforceRateLimit(env, user.id, 'test', 5, 600);
			if (limited) return limited;

			const row = await getChannel(env, user.id, decodeURIComponent(testMatch[1]));
			if (!row) return errorJson('Channel not found', 404);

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
					user.id,
				)
				.run();

			return json({ ok: result.ok, error: result.error }, 200, NO_STORE);
		}

		const detailMatch = url.pathname.match(/^\/api\/channels\/([^/]+)$/);
		if (detailMatch && method === 'DELETE') {
			const result = await env.DB.prepare(
				'DELETE FROM channels WHERE id = ? AND user_id = ?',
			)
				.bind(decodeURIComponent(detailMatch[1]), user.id)
				.run();

			if (!result.meta.changes) return errorJson('Channel not found', 404);
			return json({ ok: true }, 200, NO_STORE);
		}

		return errorJson('Not found', 404);
	} catch (error) {
		console.error('Channel API error:', error instanceof Error ? error.message : error);
		return errorJson('Something went wrong', 500);
	}
}
