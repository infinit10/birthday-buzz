import {
	ChannelConfig,
	MessagingProvider,
	ProviderCredentials,
	SendArgs,
	SendResult,
	ValidationResult,
	redactSecrets,
} from './types';

const TWILIO_API = 'https://api.twilio.com/2010-04-01';

interface TwilioErrorBody {
	code?: number;
	message?: string;
	status?: number;
}

function basicAuth(accountSid: string, authToken: string): string {
	return `Basic ${btoa(`${accountSid}:${authToken}`)}`;
}

function whatsappAddress(value: string): string {
	const trimmed = value.trim().replace(/^whatsapp:/i, '');
	return `whatsapp:${trimmed.startsWith('+') ? trimmed : `+${trimmed}`}`;
}

function isRetryableStatus(status: number): boolean {
	return status === 0 || status === 429 || status >= 500;
}

async function parseTwilioError(response: Response, authToken: string): Promise<string> {
	let text = `Twilio returned status ${response.status}`;
	try {
		const body = (await response.json()) as TwilioErrorBody;
		if (body.message) {
			text = body.code ? `${body.message} (code ${body.code})` : body.message;
		}
	} catch {
		// Keep the status-based message.
	}
	return redactSecrets(text, [authToken]);
}

export const twilioProvider: MessagingProvider = {
	type: 'whatsapp_twilio',
	capabilities: { freeform: true, requiresTemplate: false },

	async validate(credentials: ProviderCredentials): Promise<ValidationResult> {
		const { accountSid, authToken, from } = credentials;
		if (!accountSid || !authToken) {
			return { ok: false, error: 'Account SID and auth token are required' };
		}
		if (!from) {
			return { ok: false, error: 'A WhatsApp sender number is required' };
		}

		let response: Response;
		try {
			response = await fetch(
				`${TWILIO_API}/Accounts/${encodeURIComponent(accountSid)}.json`,
				{ headers: { authorization: basicAuth(accountSid, authToken) } },
			);
		} catch {
			return { ok: false, error: 'Could not reach Twilio' };
		}

		if (!response.ok) {
			const error =
				response.status === 401
					? 'Twilio rejected the account SID or auth token'
					: await parseTwilioError(response, authToken);
			return { ok: false, error };
		}

		const account = (await response.json().catch(() => ({}))) as {
			friendly_name?: string;
			status?: string;
		};
		return {
			ok: true,
			metadata: {
				friendlyName: account.friendly_name,
				status: account.status,
				from,
			},
		};
	},

	async send({ credentials, recipient, message, config }: SendArgs): Promise<SendResult> {
		const { accountSid, authToken, from } = credentials;
		if (!accountSid || !authToken) {
			return { success: false, error: 'Missing Twilio credentials', retryable: false };
		}
		if (!from) {
			return { success: false, error: 'Missing WhatsApp sender number', retryable: false };
		}

		const form = new URLSearchParams();
		form.set('To', whatsappAddress(recipient));
		form.set('From', whatsappAddress(from));

		const contentSid =
			typeof config?.contentSid === 'string' ? config.contentSid.trim() : '';
		if (contentSid) {
			const variables = message.template?.variables ?? [];
			form.set('ContentSid', contentSid);
			form.set(
				'ContentVariables',
				JSON.stringify(
					Object.fromEntries(variables.map((value, index) => [String(index + 1), value])),
				),
			);
		} else {
			form.set('Body', message.text);
		}

		let response: Response;
		try {
			response = await fetch(
				`${TWILIO_API}/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
				{
					method: 'POST',
					headers: {
						authorization: basicAuth(accountSid, authToken),
						'content-type': 'application/x-www-form-urlencoded',
					},
					body: form.toString(),
				},
			);
		} catch {
			return { success: false, error: 'Could not reach Twilio', retryable: true };
		}

		if (!response.ok) {
			const error = await parseTwilioError(response, authToken);
			return {
				success: false,
				error,
				retryable: isRetryableStatus(response.status),
			};
		}

		const body = (await response.json().catch(() => ({}))) as { sid?: string };
		return { success: true, providerMessageId: body.sid };
	},
};

export function twilioConfigFrom(value: unknown): ChannelConfig {
	if (typeof value !== 'object' || value === null) return {};
	const record = value as Record<string, unknown>;
	const config: ChannelConfig = {};
	if (typeof record.contentSid === 'string' && record.contentSid.trim()) {
		config.contentSid = record.contentSid.trim();
	}
	return config;
}
