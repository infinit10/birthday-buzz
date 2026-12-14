import Env from './interfaces/env.interface';
import { getProvider } from './providers';
import { birthdayMessage } from './lib/messages';

interface ReminderData {
	id: number | string;
	name: string;
	birth_month: number;
	birth_day: number;
}

/**
 * Single-tenant sender used until the multi-tenant scheduler
 * (feat/multitenant-cron) replaces it. Sends today's birthdays in UTC to the
 * deployment-wide Telegram chat configured in the environment.
 */
export async function sendNotification(env: Env): Promise<void> {
	const token = env.TELEGRAM_API_TOKEN;
	const chatId = env.TELEGRAM_CHAT_ID;
	if (!token || !chatId) {
		console.log('Legacy Telegram notification skipped: no token/chat ID configured');
		return;
	}

	const provider = getProvider('telegram');
	if (!provider) return;

	try {
		const queryResponse = await env.DB.prepare('SELECT * FROM reminders').all<ReminderData>();
		const reminderList = queryResponse.results ?? [];

		const currentMonth = new Date().getUTCMonth() + 1;
		const currentDate = new Date().getUTCDate();

		const toSendNotification = reminderList
			.filter(
				(reminder) =>
					reminder.birth_month === currentMonth && reminder.birth_day === currentDate,
			)
			.map((reminder) => reminder.name);

		for (const name of toSendNotification) {
			const result = await provider.send({
				credentials: { botToken: token },
				recipient: chatId,
				message: { text: birthdayMessage(name) },
			});
			if (!result.success) {
				console.error('Failed to send legacy notification:', result.error);
			}
		}
	} catch (error) {
		console.error('Worker error: ', error);
	}
}
