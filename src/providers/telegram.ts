import {
	MessagingProvider,
	ProviderCredentials,
	SendArgs,
	SendResult,
	ValidationResult,
} from './types';

const TELEGRAM_API = 'https://api.telegram.org';
const TOKEN_RE = /^\d{5,}:[A-Za-z0-9_-]{20,}$/;

interface TelegramApiResponse {
	ok: boolean;
	result?: unknown;
	description?: string;
	error_code?: number;
	parameters?: { retry_after?: number };
}

interface TelegramApiResult {
	status: number;
	ok: boolean;
	result?: unknown;
	description?: string;
	errorCode?: number;
	retryAfter?: number;
}

interface TelegramUpdate {
	message?: {
		chat?: {
			id?: number;
			type?: string;
			title?: string;
			username?: string;
			first_name?: string;
			last_name?: string;
		};
		from?: { username?: string; first_name?: string; last_name?: string };
	};
}

async function callTelegram(
	token: string,
	method: string,
	payload?: Record<string, unknown>,
): Promise<TelegramApiResult> {
	let response: Response;
	try {
		response = await fetch(`${TELEGRAM_API}/bot${token}/${method}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload ?? {}),
		});
	} catch {
		// The request URL contains the bot token, so never surface the raw error.
		return { status: 0, ok: false, description: 'Could not reach the Telegram API' };
	}

	let data: TelegramApiResponse | null = null;
	try {
		data = (await response.json()) as TelegramApiResponse;
	} catch {
		data = null;
	}

	if (response.ok && data?.ok) {
		return { status: response.status, ok: true, result: data.result };
	}

	return {
		status: response.status,
		ok: false,
		description: data?.description ?? `Telegram API returned status ${response.status}`,
		errorCode: data?.error_code,
		retryAfter: data?.parameters?.retry_after,
	};
}

function isRetryable(result: TelegramApiResult): boolean {
	return result.status === 0 || result.status === 429 || result.status >= 500;
}

export const telegramProvider: MessagingProvider = {
	type: 'telegram',
	capabilities: { freeform: true, requiresTemplate: false },

	async validate(credentials: ProviderCredentials): Promise<ValidationResult> {
		const token = credentials.botToken;
		if (!token || !TOKEN_RE.test(token)) {
			return { ok: false, error: 'Bot token looks malformed' };
		}

		const result = await callTelegram(token, 'getMe');
		if (!result.ok) {
			return {
				ok: false,
				error:
					result.errorCode === 401
						? 'Telegram rejected this bot token'
						: result.description ?? 'Could not verify the bot token',
			};
		}

		const bot = result.result as { username?: string; first_name?: string } | undefined;
		return {
			ok: true,
			metadata: {
				username: bot?.username,
				name: bot?.first_name,
			},
		};
	},

	async send({ credentials, recipient, message }: SendArgs): Promise<SendResult> {
		const token = credentials.botToken;
		if (!token) return { success: false, error: 'Missing bot token', retryable: false };
		if (!recipient) return { success: false, error: 'Missing chat ID', retryable: false };

		const result = await callTelegram(token, 'sendMessage', {
			chat_id: recipient,
			text: message.text,
			disable_web_page_preview: true,
		});

		if (result.ok) {
			const sent = result.result as { message_id?: number } | undefined;
			return {
				success: true,
				providerMessageId: sent?.message_id ? String(sent.message_id) : undefined,
			};
		}

		return {
			success: false,
			error: result.description ?? 'Telegram rejected the message',
			retryable: isRetryable(result),
		};
	},
};

export interface DiscoveredChat {
	chatId: string;
	name: string;
	type: string;
}

interface DiscoverResult {
	ok: boolean;
	chats: DiscoveredChat[];
	error?: string;
}

/**
 * Reads recent updates from the user's bot so onboarding can capture the chat ID
 * after they send `/start`. Fails cleanly when a webhook is configured on the bot.
 */
export async function discoverTelegramChats(token: string): Promise<DiscoverResult> {
	if (!TOKEN_RE.test(token)) {
		return { ok: false, chats: [], error: 'Bot token looks malformed' };
	}

	const result = await callTelegram(token, 'getUpdates', {
		offset: -1,
		limit: 100,
		allowed_updates: ['message'],
	});

	if (!result.ok) {
		if (result.status === 409 || /webhook/i.test(result.description ?? '')) {
			return {
				ok: false,
				chats: [],
				error:
					'This bot has a webhook configured, so chat IDs cannot be discovered automatically. Copy your chat ID from @userinfobot instead.',
			};
		}
		return { ok: false, chats: [], error: result.description ?? 'Could not read bot updates' };
	}

	const updates = (result.result as TelegramUpdate[] | undefined) ?? [];
	const seen = new Map<string, DiscoveredChat>();
	for (const update of updates) {
		const chat = update.message?.chat;
		if (!chat?.id) continue;
		const chatId = String(chat.id);
		if (seen.has(chatId)) continue;
		const name =
			chat.title ??
			[chat.first_name, chat.last_name].filter(Boolean).join(' ') ??
			chat.username ??
			chatId;
		seen.set(chatId, { chatId, name, type: chat.type ?? 'private' });
	}

	return { ok: true, chats: [...seen.values()] };
}
