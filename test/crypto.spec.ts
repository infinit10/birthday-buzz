import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import {
	decryptJson,
	encryptJson,
	randomToken,
	sha256Hex,
} from '../src/lib/crypto';

describe('crypto helpers', () => {
	it('encrypts and decrypts JSON round-trip', async () => {
		const value = { botToken: 'secret-token', nested: { ok: true } };
		const encrypted = await encryptJson(env.ENCRYPTION_KEY, value);

		expect(encrypted.startsWith('v2.')).toBe(true);
		expect(encrypted).not.toContain('secret-token');
		expect(await decryptJson(env.ENCRYPTION_KEY, encrypted)).toEqual(value);
	});

	it('binds ciphertext to additional authenticated data', async () => {
		const encrypted = await encryptJson(env.ENCRYPTION_KEY, { a: 1 }, 'channel:one');

		expect(await decryptJson(env.ENCRYPTION_KEY, encrypted, 'channel:one')).toEqual({
			a: 1,
		});
		await expect(
			decryptJson(env.ENCRYPTION_KEY, encrypted, 'channel:two'),
		).rejects.toThrow();
		await expect(decryptJson(env.ENCRYPTION_KEY, encrypted)).rejects.toThrow();

		// Older payload versions are not accepted at all.
		const downgraded = encrypted.replace(/^v2\./, 'v1.');
		await expect(
			decryptJson(env.ENCRYPTION_KEY, downgraded, 'channel:one'),
		).rejects.toThrow();
	});

	it('fails to decrypt tampered ciphertext', async () => {
		const encrypted = await encryptJson(env.ENCRYPTION_KEY, { a: 1 });
		const tampered = `${encrypted.slice(0, -4)}AAAA`;
		await expect(decryptJson(env.ENCRYPTION_KEY, tampered)).rejects.toThrow();
	});

	it('rejects keys that are not 32 bytes', async () => {
		await expect(encryptJson(btoa('too-short'), { a: 1 })).rejects.toThrow(
			'ENCRYPTION_KEY must decode to 32 bytes',
		);
	});

	it('generates random tokens and stable hashes', async () => {
		const first = randomToken();
		const second = randomToken();
		expect(first).not.toBe(second);
		expect(first.length).toBeGreaterThan(30);

		const hash = await sha256Hex('hello');
		expect(hash).toBe(
			'2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
		);
	});
});
