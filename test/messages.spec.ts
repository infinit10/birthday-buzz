import { describe, expect, it } from 'vitest';
import {
	DEFAULT_REMINDER_TEMPLATE,
	birthdayOutbound,
	renderReminderTemplate,
} from '../src/lib/messages';

describe('reminder templates', () => {
	const context = { name: 'Ada Lovelace', month: 12, day: 10, year: 1815 };

	it('uses the default template when none is configured', () => {
		expect(renderReminderTemplate(null, context)).toBe(
			DEFAULT_REMINDER_TEMPLATE.replace('{name}', context.name),
		);
		expect(renderReminderTemplate('   ', context)).toContain('Ada Lovelace');
	});

	it('renders the supported placeholders', () => {
		expect(
			renderReminderTemplate(
				'{name} was born on {month} {day}, {year}.',
				context,
			),
		).toBe('Ada Lovelace was born on December 10, 1815.');
	});

	it('leaves unknown placeholders untouched and blanks a missing year', () => {
		expect(
			renderReminderTemplate('{name} {favourite} {year}', {
				...context,
				year: null,
			}),
		).toBe('Ada Lovelace {favourite} ');
	});

	it('keeps the approved WhatsApp template variables', () => {
		const outbound = birthdayOutbound(context, 'Custom {name}');
		expect(outbound.text).toBe('Custom Ada Lovelace');
		expect(outbound.template).toEqual({
			name: 'birthday_reminder',
			language: 'en',
			variables: ['Ada Lovelace'],
		});
	});
});
