export function nowIso(): string {
	return new Date().toISOString();
}

export function newId(): string {
	return crypto.randomUUID();
}

export async function first<T>(statement: D1PreparedStatement): Promise<T | null> {
	return (await statement.first<T>()) ?? null;
}

export async function all<T>(statement: D1PreparedStatement): Promise<T[]> {
	const result = await statement.all<T>();
	return result.results ?? [];
}
