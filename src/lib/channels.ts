import Env from '../interfaces/env.interface';
import { decryptJson, encryptJson } from './crypto';
import { ChannelConfig, ChannelType, OutboundMessage, ProviderCredentials, isChannelType } from '../providers/types';
import { getProvider } from '../providers';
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
	return decryptJson<ProviderCredentials>(
		env.ENCRYPTION_KEY,
		row.credentials_enc,
		channelAad(row),
	);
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
