import dashboardScript from '../client/dashboard.bundle';

const SCRIPT_HEADERS = {
	'content-type': 'application/javascript; charset=utf-8',
	'cache-control': 'public, max-age=300',
} as const;

export function handleDashboardScript(): Response {
	return new Response(dashboardScript, { headers: SCRIPT_HEADERS });
}
