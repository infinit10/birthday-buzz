export default interface Env {
	DB: D1Database;
	APP_BASE_URL: string;
	GOOGLE_CLIENT_ID: string;
	GOOGLE_CLIENT_SECRET: string;
	ENCRYPTION_KEY: string;

	/** Deployment-wide Telegram sender used until the multi-tenant scheduler lands. */
	TELEGRAM_API_TOKEN?: string;
	TELEGRAM_CHAT_ID?: string;
}
