import { OutboundMessage } from '../providers/types';

export function birthdayMessage(name: string): string {
	return `Reminder:\n\nToday is ${name}'s birthday. Reminding you as you're a very forgetful person\n\n~ BirthdayBuzz`;
}

export function testMessage(): string {
	return 'BirthdayBuzz test message. If you can read this, your reminder channel is working.';
}

/**
 * Providers that require templates (e.g. WhatsApp business-initiated messages)
 * read `template.variables`; free-form providers use `text`.
 */
export function birthdayOutbound(name: string): OutboundMessage {
	return {
		text: birthdayMessage(name),
		template: {
			name: 'birthday_reminder',
			language: 'en',
			variables: [name],
		},
	};
}

export function testOutbound(): OutboundMessage {
	return {
		text: testMessage(),
		template: {
			name: 'birthday_reminder',
			language: 'en',
			variables: ['Test'],
		},
	};
}
