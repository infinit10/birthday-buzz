import { OutboundMessage } from '../providers/types';

export const MAX_TEMPLATE_LENGTH = 1000;

export const DEFAULT_REMINDER_TEMPLATE =
	"Reminder:\n\nToday is {name}'s birthday. Reminding you as you're a very forgetful person\n\n~ BirthdayBuzz";

const MONTH_NAMES = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

export interface BirthdayMessageContext {
	name: string;
	month: number;
	day: number;
	year?: number | null;
}

/**
 * Renders a user's reminder template. Falls back to the default when the
 * template is empty. Unknown placeholders are left untouched.
 */
export function renderReminderTemplate(
	template: string | null | undefined,
	context: BirthdayMessageContext,
): string {
	const text = template && template.trim() ? template : DEFAULT_REMINDER_TEMPLATE;
	return text
		.replaceAll('{name}', context.name)
		.replaceAll('{month}', MONTH_NAMES[context.month - 1] ?? '')
		.replaceAll('{day}', String(context.day))
		.replaceAll('{year}', context.year ? String(context.year) : '');
}

export function birthdayMessage(
	context: BirthdayMessageContext,
	template?: string | null,
): string {
	return renderReminderTemplate(template, context);
}

export function testMessage(): string {
	return 'BirthdayBuzz test message. If you can read this, your reminder channel is working.';
}

/**
 * Providers that require templates (e.g. WhatsApp business-initiated messages)
 * read `template.variables`; free-form providers use `text`. Custom templates
 * only change the free-form text: WhatsApp still sends the approved template.
 */
export function birthdayOutbound(
	context: BirthdayMessageContext,
	template?: string | null,
): OutboundMessage {
	return {
		text: birthdayMessage(context, template),
		template: {
			name: 'birthday_reminder',
			language: 'en',
			variables: [context.name],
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
