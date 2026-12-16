import Env from '../interfaces/env.interface';
import { decryptJson, encryptJson } from './crypto';
import { nowIso } from './db';
import { ChannelConfig, ChannelType, OutboundMessage, ProviderCredentials, isChannelType } from '../providers/types';
import { getProvider } from '../providers';
import { logEvent } from './log';
import { normalizePhoneE164, safeJsonParse, trimmedString } from './validate';

export interface ChannelRow {
	id: string;
	user_id: string;
	type: ChannelType;
	label: string;
	recipient: string;
	credentials_enc: string;
	config_json: string;
	status: 'active' | 'unverified' | 'invalid';
	last_verified_at: string | null;
	last_error: string | null;
	created_at: string;
	updated_at: string;
}

export interface PublicChannel {
	id: string;
	type: ChannelType;
	label: string;
	recipient: string;
	status: ChannelRow['status'];
	lastVerifiedAt: string | null;
	lastError: string | null;
	config: ChannelConfig;
}

export function serializeChannel(row: ChannelRow): PublicChannel {
	return {
		id: row.id,
		type: row.type,
		label: row.label,
		recipient: row.recipient,
		status: row.status,
		lastVerifiedAt: row.last_verified_at,
		lastError: row.last_error,
		config: safeJsonParse<ChannelConfig>(row.config_json, {}),
	};
}

/**
 * Additional authenticated data for a channel ciphertext. Binding to the row's
 * id and immutable attributes means a copied `credentials_enc` value cannot be
 * decrypted in another row (or another tenant's row).
 */
export function channelAad(
	channel: Pick<ChannelRow, 'id' | 'user_id' | 'type' | 'recipient'>,
): string {
	return JSON.stringify([
		'birthdaybuzz-channel',
		channel.id,
		channel.user_id,
		channel.type,
		channel.recipient,
	]);
}

export async function encryptCredentials(
	env: Env,
	credentials: ProviderCredentials,
	channel: Pick<ChannelRow, 'id' | 'user_id' | 'type' | 'recipient'>,
): Promise<string> {
	return encryptJson(env.ENCRYPTION_KEY, credentials, channelAad(channel));
}

export async function decryptCredentials(
	env: Env,
	row: ChannelRow,
): Promise<ProviderCredentials> {
	const aad = channelAad(row);

	try {
		return await decryptJson<ProviderCredentials>(
			env.ENCRYPTION_KEY,
			row.credentials_enc,
			aad,
		);
	} catch (error) {
		if (!env.ENCRYPTION_KEY_PREVIOUS) throw error;

		// The row was written before a key rotation. Decrypt with the old key,
		// then rewrite it under the current one so the old key can eventually
		// be removed.
		const credentials = await decryptJson<ProviderCredentials>(
			env.ENCRYPTION_KEY_PREVIOUS,
			row.credentials_enc,
			aad,
		);
		await rewrapChannelCredentials(env, row, credentials);
		return credentials;
	}
}

async function rewrapChannelCredentials(
	env: Env,
	row: ChannelRow,
	credentials: ProviderCredentials,
): Promise<void> {
	try {
		const encrypted = await encryptCredentials(env, credentials, row);
		const result = await env.DB.prepare(
			`UPDATE channels
			 SET credentials_enc = ?, updated_at = ?
			 WHERE id = ? AND user_id = ? AND credentials_enc = ?`,
		)
			.bind(encrypted, nowIso(), row.id, row.user_id, row.credentials_enc)
			.run();

		if (result.meta.changes) {
			logEvent('info', 'credential_rewrapped', { channelId: row.id });
		}
	} catch (error) {
		// Never fail a send because the opportunistic rewrite failed; the old
		// key is still configured and the bulk endpoint can retry it.
		logEvent('warn', 'credential_rewrap_failed', {
			channelId: row.id,
			error: error instanceof Error ? error.message : 'unknown',
		});
	}
}

export interface RewrapSummary {
	total: number;
	rewrapped: number;
	failed: number;
}

/**
 * Rewrites every channel ciphertext under the current key. Rows already using
 * the current key are left untouched. Used to retire `ENCRYPTION_KEY_PREVIOUS`.
 */
export async function rewrapAllChannelCredentials(env: Env): Promise<RewrapSummary> {
	const rows = await env.DB.prepare('SELECT * FROM channels ORDER BY created_at').all<ChannelRow>();
	const summary: RewrapSummary = {
		total: rows.results?.length ?? 0,
		rewrapped: 0,
		failed: 0,
	};

	for (const row of rows.results ?? []) {
		const aad = channelAad(row);

		try {
			await decryptJson<ProviderCredentials>(
				env.ENCRYPTION_KEY,
				row.credentials_enc,
				aad,
			);
			continue;
		} catch {
			// Fall through to the previous key.
		}

		if (!env.ENCRYPTION_KEY_PREVIOUS) {
			summary.failed += 1;
			continue;
		}

		try {
			const credentials = await decryptJson<ProviderCredentials>(
				env.ENCRYPTION_KEY_PREVIOUS,
				row.credentials_enc,
				aad,
			);
			const encrypted = await encryptCredentials(env, credentials, row);
			const result = await env.DB.prepare(
				`UPDATE channels
				 SET credentials_enc = ?, updated_at = ?
				 WHERE id = ? AND user_id = ? AND credentials_enc = ?`,
			)
				.bind(encrypted, nowIso(), row.id, row.user_id, row.credentials_enc)
				.run();

			if (result.meta.changes) {
				summary.rewrapped += 1;
			} else {
				// A concurrent request already rotated this row.
				summary.failed += 1;
			}
		} catch (error) {
			summary.failed += 1;
			logEvent('warn', 'credential_rewrap_failed', {
				channelId: row.id,
				error: error instanceof Error ? error.message : 'unknown',
			});
		}
	}

	logEvent('info', 'credential_rewrap_run', { ...summary });
	return summary;
}

type CredentialParseResult =
	| { ok: true; credentials: ProviderCredentials }
	| { ok: false; error: string };

export function parseCredentials(
	type: ChannelType,
	value: unknown,
): CredentialParseResult {
	if (typeof value !== 'object' || value === null) {
		return { ok: false, error: 'Credentials are required' };
	}
	const input = value as Record<string, unknown>;

	if (type === 'telegram') {
		const botToken = trimmedString(input.botToken, 200);
		if (!botToken) return { ok: false, error: 'Bot token is required' };
		return { ok: true, credentials: { botToken } };
	}

	if (type === 'whatsapp_twilio') {
		const accountSid = trimmedString(input.accountSid, 100);
		const authToken = trimmedString(input.authToken, 200);
		const from = trimmedString(input.from, 40);
		if (!accountSid || !authToken || !from) {
			return { ok: false, error: 'Account SID, auth token and sender number are required' };
		}
		return { ok: true, credentials: { accountSid, authToken, from } };
	}

	if (type === 'whatsapp_meta') {
		const accessToken = trimmedString(input.accessToken, 500);
		const phoneNumberId = trimmedString(input.phoneNumberId, 100);
		if (!accessToken || !phoneNumberId) {
			return { ok: false, error: 'Access token and phone number ID are required' };
		}
		return { ok: true, credentials: { accessToken, phoneNumberId } };
	}

	return { ok: false, error: 'Unsupported channel type' };
}

type RecipientResult = { ok: true; recipient: string } | { ok: false; error: string };

export function normalizeRecipient(type: ChannelType, value: unknown): RecipientResult {
	if (type === 'telegram') {
		if (typeof value !== 'string' || !/^-?\d+$/.test(value.trim())) {
			return { ok: false, error: 'Telegram chat ID must be numeric' };
		}
		return { ok: true, recipient: value.trim() };
	}

	const phone = normalizePhoneE164(value);
	if (!phone) {
		return { ok: false, error: 'Enter a valid phone number in international format' };
	}
	return { ok: true, recipient: phone };
}

export function defaultChannelLabel(type: ChannelType): string {
	switch (type) {
		case 'telegram':
			return 'Telegram';
		case 'whatsapp_twilio':
			return 'WhatsApp (Twilio)';
		case 'whatsapp_meta':
			return 'WhatsApp (Meta)';
	}
}

export async function sendToChannel(
	env: Env,
	channel: ChannelRow,
	message: OutboundMessage,
): Promise<{
	ok: boolean;
	error?: string;
	retryable?: boolean;
	providerMessageId?: string;
}> {
	const provider = getProvider(channel.type);
	if (!provider) return { ok: false, error: 'Unsupported channel type', retryable: false };

	let credentials: ProviderCredentials;
	try {
		credentials = await decryptCredentials(env, channel);
	} catch {
		return { ok: false, error: 'Stored credentials could not be decrypted', retryable: false };
	}

	const result = await provider.send({
		credentials,
		recipient: channel.recipient,
		message,
		config: safeJsonParse<ChannelConfig>(channel.config_json, {}),
	});

	return {
		ok: result.success,
		error: result.error,
		retryable: result.retryable,
		providerMessageId: result.providerMessageId,
	};
}

export function validateChannelType(value: unknown): value is ChannelType {
	return isChannelType(value);
}
