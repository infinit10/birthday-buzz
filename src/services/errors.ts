/**
 * Expected, user-facing failure raised by a service. The route layer maps this
 * to an HTTP response; anything else is treated as an unexpected 500.
 */
export class ServiceError extends Error {
	constructor(
		message: string,
		readonly status = 400,
		readonly extra: Record<string, unknown> = {},
	) {
		super(message);
		this.name = 'ServiceError';
	}
}
