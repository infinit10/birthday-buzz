import { ChannelType, MessagingProvider, isChannelType } from './types';
import { metaProvider } from './meta';
import { telegramProvider } from './telegram';
import { twilioProvider } from './twilio';

const PROVIDERS: Partial<Record<ChannelType, MessagingProvider>> = {
	telegram: telegramProvider,
	whatsapp_twilio: twilioProvider,
	whatsapp_meta: metaProvider,
};

export function getProvider(type: ChannelType): MessagingProvider | null {
	return PROVIDERS[type] ?? null;
}

export function requireProvider(type: unknown): MessagingProvider | null {
	if (!isChannelType(type)) return null;
	return getProvider(type);
}

export * from './types';
export { telegramProvider, discoverTelegramChats } from './telegram';
export { twilioProvider } from './twilio';
export { metaProvider } from './meta';
