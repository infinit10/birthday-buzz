export type ChannelType = 'telegram' | 'whatsapp_twilio' | 'whatsapp_meta';

export const CHANNEL_TYPES: ChannelType[] = [
	'telegram',
	'whatsapp_twilio',
	'whatsapp_meta',
];

export function isChannelType(value: unknown): value is ChannelType {
	return typeof value === 'string' && (CHANNEL_TYPES as string[]).includes(value);
}

export type ProviderCredentials = Record<string, string>;
export type ChannelConfig = Record<string, unknown>;

export interface OutboundMessage {
	/** Plain text body. Used directly by free-form providers. */
	text: string;
	/** Optional template reference for providers that require templates. */
	template?: {
		name: string;
		language: string;
		variables: string[];
	};
}

export interface ValidationResult {
	ok: boolean;
	error?: string;
	/** Non-secret information safe to show in the dashboard (e.g. bot username). */
	metadata?: Record<string, unknown>;
}

export interface SendResult {
	success: boolean;
	providerMessageId?: string;
	error?: string;
	retryable?: boolean;
}

export interface SendArgs {
	credentials: ProviderCredentials;
	recipient: string;
	message: OutboundMessage;
	config?: ChannelConfig;
}

export interface MessagingProvider {
	type: ChannelType;
	capabilities: {
		freeform: boolean;
		requiresTemplate: boolean;
	};
	validate(credentials: ProviderCredentials, config?: ChannelConfig): Promise<ValidationResult>;
	send(args: SendArgs): Promise<SendResult>;
}

/** Removes credential-looking strings before anything is shown to a user or logged. */
export function redactSecrets(message: string, secrets: string[]): string {
	let redacted = message;
	for (const secret of secrets) {
		if (!secret) continue;
		redacted = redacted.split(secret).join('[redacted]');
	}
	return redacted;
}

export function nonRetryable(error: string): SendResult {
	return { success: false, error, retryable: false };
}
