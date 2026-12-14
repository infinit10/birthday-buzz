const JSON_HEADERS = {
	'content-type': 'application/json; charset=utf-8',
} as const;

export const NO_STORE = { 'cache-control': 'no-store' } as const;

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { ...JSON_HEADERS, ...headers },
	});
}

export function errorJson(message: string, status = 400, extra: Record<string, unknown> = {}): Response {
	return json({ error: message, ...extra }, status);
}

export function redirect(location: string, status = 302, headers: HeadersInit = {}): Response {
	return new Response(null, {
		status,
		headers: { location, ...headers },
	});
}

export async function readJson<T>(request: Request): Promise<T | null> {
	const contentType = request.headers.get('content-type') ?? '';
	if (!contentType.includes('application/json')) return null;
	try {
		return (await request.json()) as T;
	} catch {
		return null;
	}
}

export function parseCookies(header: string | null): Record<string, string> {
	const cookies: Record<string, string> = {};
	if (!header) return cookies;
	for (const part of header.split(';')) {
		const index = part.indexOf('=');
		if (index === -1) continue;
		const name = part.slice(0, index).trim();
		const value = part.slice(index + 1).trim();
		if (name) cookies[name] = decodeURIComponent(value);
	}
	return cookies;
}

export function getCookie(request: Request, name: string): string | null {
	return parseCookies(request.headers.get('cookie'))[name] ?? null;
}

interface CookieOptions {
	secure?: boolean;
	maxAgeSeconds?: number;
	path?: string;
	sameSite?: 'Lax' | 'Strict' | 'None';
	httpOnly?: boolean;
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
	const parts = [`${name}=${encodeURIComponent(value)}`];
	parts.push(`Path=${options.path ?? '/'}`);
	parts.push(`SameSite=${options.sameSite ?? 'Lax'}`);
	parts.push(`HttpOnly=${options.httpOnly === false ? 'false' : 'true'}`);
	if (options.secure) parts.push('Secure');
	if (options.maxAgeSeconds !== undefined) parts.push(`Max-Age=${options.maxAgeSeconds}`);
	return parts.join('; ');
}

export function clearCookie(name: string, options: CookieOptions = {}): string {
	return serializeCookie(name, '', { ...options, maxAgeSeconds: 0 });
}

export function isSecureRequest(request: Request): boolean {
	return new URL(request.url).protocol === 'https:';
}

export function requestOrigin(request: Request): string {
	return new URL(request.url).origin;
}

export function isSameOrigin(request: Request, appBaseUrl: string): boolean {
	try {
		const expected = new URL(appBaseUrl).origin;
		const originHeader = request.headers.get('origin');
		if (originHeader && originHeader !== expected) return false;
		return new URL(request.url).origin === expected;
	} catch {
		return false;
	}
}

const HTML_ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};

export function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export function html(body: string, status = 200, headers: HeadersInit = {}): Response {
	return new Response(body, {
		status,
		headers: { 'content-type': 'text/html;charset=UTF-8', ...headers },
	});
}

export function withSecurityHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('x-content-type-options', 'nosniff');
	headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	headers.set('x-frame-options', 'DENY');
	headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	return new Response(response.body, { status: response.status, headers });
}

export function clientIp(request: Request): string {
	return request.headers.get('cf-connecting-ip') ?? 'unknown';
}

/**
 * Rejects state-changing requests whose Origin does not match APP_BASE_URL.
 * Combined with SameSite=Lax session cookies this guards against CSRF.
 */
export function guardSameOrigin(request: Request, appBaseUrl: string): Response | null {
	const method = request.method.toUpperCase();
	if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
	if (isSameOrigin(request, appBaseUrl)) return null;
	return errorJson('Request origin is not allowed', 403);
}
