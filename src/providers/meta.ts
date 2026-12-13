import {
	ChannelConfig,
	MessagingProvider,
	ProviderCredentials,
	SendArgs,
	SendResult,
	ValidationResult,
	redactSecrets,
} from './types';

const GRAPH_API = 'https://graph.facebook.com/v21.0';

interface MetaErrorBody {
	error?: {
		message?: string;
		type?: string;
		code?: number;
		error_subcode?: number;
	};
}

function metaRecipient(value: string): string {
	return value.trim().replace(/^whatsapp:/i, '').replace(/^\+/, '');
}

function isRetryableStatus(status: number): boolean {
	return status === 0 || status === 429 || status >= 500;
}

async function parseMetaError(response: Response, accessToken: string): Promise<string> {
	let text = `WhatsApp Cloud API returned status ${response.status}`;
	try {
		const body = (await response.json()) as MetaErrorBody;
		const error = body.error;
		if (error?.message) {
			text = error.code ? `${error.message} (code ${error.code})` : error.message;
			if (error.code === 131047) {
				text += ' — use an approved template for messages sent outside the 24-hour window';
			}
		}
	} catch {
		// Keep the status-based message.
	}
	return redactSecrets(text, [accessToken]);
}

export const metaProvider: MessagingProvider = {
	type: 'whatsapp_meta',
	capabilities: { freeform: false, requiresTemplate: true },

	async validate(credentials: ProviderCredentials): Promise<ValidationResult> {
		const { accessToken, phoneNumberId } = credentials;
		if (!accessToken || !phoneNumberId) {
			return { ok: false, error: 'Access token and phone number ID are required' };
		}

		let response: Response;
		try {
			response = await fetch(
				`${GRAPH_API}/${encodeURIComponent(phoneNumberId)}?fields=display_phone_number,verified_name`,
				{ headers: { authorization: `Bearer ${accessToken}` } },
			);
		} catch {
			return { ok: false, error: 'Could not reach the WhatsApp Cloud API' };
		}

		if (!response.ok) {
			const error =
				response.status === 401 || response.status === 403
					? 'Meta rejected the access token or phone number ID'
					: await parseMetaError(response, accessToken);
			return { ok: false, error };
		}

		const phone = (await response.json().catch(() => ({}))) as {
			display_phone_number?: string;
			verified_name?: string;
		};
		return {
			ok: true,
			metadata: {
				displayPhoneNumber: phone.display_phone_number,
				verifiedName: phone.verified_name,
			},
		};
	},

	async send({ credentials, recipient, message, config }: SendArgs): Promise<SendResult> {
		const { accessToken, phoneNumberId } = credentials;
		if (!accessToken || !phoneNumberId) {
			return { success: false, error: 'Missing Meta credentials', retryable: false };
		}

		const templateName =
			typeof config?.templateName === 'string' ? config.templateName.trim() : '';
		const languageCode =
			typeof config?.languageCode === 'string' && config.languageCode.trim()
				? config.languageCode.trim()
				: 'en_US';

		const payload: Record<string, unknown> = {
			messaging_product: 'whatsapp',
			recipient_type: 'individual',
			to: metaRecipient(recipient),
		};

		if (templateName) {
			const variables = message.template?.variables ?? [];
			payload.type = 'template';
			payload.template = {
				name: templateName,
				language: { code: languageCode },
				components: [
					{
						type: 'body',
						parameters: variables.map((value) => ({ type: 'text', text: value })),
					},
				],
			};
		} else {
			payload.type = 'text';
			payload.text = { preview_url: false, body: message.text };
		}

		let response: Response;
		try {
			response = await fetch(
				`${GRAPH_API}/${encodeURIComponent(phoneNumberId)}/messages`,
				{
					method: 'POST',
					headers: {
						authorization: `Bearer ${accessToken}`,
						'content-type': 'application/json',
					},
					body: JSON.stringify(payload),
				},
			);
		} catch {
			return { success: false, error: 'Could not reach the WhatsApp Cloud API', retryable: true };
		}

		if (!response.ok) {
			const error = await parseMetaError(response, accessToken);
			return {
				success: false,
				error,
				retryable: isRetryableStatus(response.status),
			};
		}

		const body = (await response.json().catch(() => ({}))) as {
			messages?: Array<{ id?: string }>;
		};
		return { success: true, providerMessageId: body.messages?.[0]?.id };
	},
};

export function metaConfigFrom(value: unknown): ChannelConfig {
	if (typeof value !== 'object' || value === null) return {};
	const record = value as Record<string, unknown>;
	const config: ChannelConfig = {};
	if (typeof record.templateName === 'string' && record.templateName.trim()) {
		config.templateName = record.templateName.trim();
	}
	if (typeof record.languageCode === 'string' && record.languageCode.trim()) {
		config.languageCode = record.languageCode.trim();
	}
	return config;
}
