import { errorJson } from '../lib/http';
import { ServiceError } from '../services/errors';

/**
 * Maps a thrown service error to an HTTP response. Anything that is not a
 * ServiceError is an unexpected failure, so it is logged and hidden.
 */
export function handleRouteError(error: unknown, label: string): Response {
	if (error instanceof ServiceError) {
		if (error.status >= 500) {
			console.error(label, error.message);
		}
		return errorJson(error.message, error.status, error.extra);
	}

	console.error(label, error instanceof Error ? error.message : error);
	return errorJson('Something went wrong', 500);
}
