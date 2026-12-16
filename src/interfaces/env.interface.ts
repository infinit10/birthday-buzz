export default interface Env {
	DB: D1Database;
	APP_BASE_URL: string;
	GOOGLE_CLIENT_ID: string;
	GOOGLE_CLIENT_SECRET: string;
	ENCRYPTION_KEY: string;
	/** Previous key, accepted for decryption during a rotation. */
	ENCRYPTION_KEY_PREVIOUS?: string;
	/** Bearer token for the one-off credential rewrap endpoint. */
	ADMIN_TOKEN?: string;
}
