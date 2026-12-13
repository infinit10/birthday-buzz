const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

const ENCRYPTION_VERSION = 'v2';
const IV_BYTES = 12;
const KEY_BYTES = 32;

export function bytesToBase64(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
	return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(value: string): Uint8Array {
	const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
	const padding = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
	return base64ToBytes(base64 + padding);
}

export function randomToken(byteLength = 32): string {
	const bytes = new Uint8Array(byteLength);
	crypto.getRandomValues(bytes);
	return bytesToBase64Url(bytes);
}

export async function sha256Hex(value: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', ENCODER.encode(value));
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

/** Compares two strings without exiting on the first differing character. */
export function secureCompare(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let difference = 0;
	for (let i = 0; i < a.length; i += 1) {
		difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return difference === 0;
}

async function importEncryptionKey(base64Key: string): Promise<CryptoKey> {
	const raw = base64ToBytes(base64Key);
	if (raw.byteLength !== KEY_BYTES) {
		throw new Error(`ENCRYPTION_KEY must decode to ${KEY_BYTES} bytes`);
	}
	return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
		'encrypt',
		'decrypt',
	]);
}

/**
 * Encrypts a JSON-serialisable value with AES-GCM.
 * Stored format: `v2.<iv base64url>.<ciphertext base64url>`.
 *
 * `aad` is authenticated but not stored. Callers use it to bind a ciphertext
 * to the row it belongs to, so moving the blob to another row fails decryption.
 */
export async function encryptJson(
	base64Key: string,
	value: unknown,
	aad?: string,
): Promise<string> {
	const key = await importEncryptionKey(base64Key);
	const iv = new Uint8Array(IV_BYTES);
	crypto.getRandomValues(iv);
	const plaintext = ENCODER.encode(JSON.stringify(value));
	const algorithm: {
		name: 'AES-GCM';
		iv: Uint8Array;
		additionalData?: Uint8Array;
	} = { name: 'AES-GCM', iv };
	if (aad) algorithm.additionalData = ENCODER.encode(aad);
	const ciphertext = await crypto.subtle.encrypt(algorithm, key, plaintext);
	return [
		ENCRYPTION_VERSION,
		bytesToBase64Url(iv),
		bytesToBase64Url(new Uint8Array(ciphertext)),
	].join('.');
}

export async function decryptJson<T>(
	base64Key: string,
	payload: string,
	aad?: string,
): Promise<T> {
	const [version, ivPart, ciphertextPart] = payload.split('.');
	if (version !== ENCRYPTION_VERSION || !ivPart || !ciphertextPart) {
		throw new Error('Unsupported encrypted payload');
	}

	const key = await importEncryptionKey(base64Key);
	const iv = base64UrlToBytes(ivPart);
	const ciphertext = base64UrlToBytes(ciphertextPart);
	const algorithm: {
		name: 'AES-GCM';
		iv: Uint8Array;
		additionalData?: Uint8Array;
	} = { name: 'AES-GCM', iv };
	// A v2 ciphertext is always bound to its AAD when one is supplied.
	if (aad) {
		algorithm.additionalData = ENCODER.encode(aad);
	}
	const plaintext = await crypto.subtle.decrypt(algorithm, key, ciphertext);
	return JSON.parse(DECODER.decode(plaintext)) as T;
}
