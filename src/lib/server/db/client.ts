import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import * as schema from "./schema";

const requiredEnv = (key: string): string => {
	const value = process.env[key];
	if (!value) {
		throw new Error(`${key} environment variable must be set`);
	}
	return value;
};

export const getDatabaseUrl = (): string => {
	if (process.env.DATABASE_URL) {
		return process.env.DATABASE_URL;
	}

	const user = encodeURIComponent(requiredEnv("POSTGRES_USER"));
	const password = encodeURIComponent(requiredEnv("POSTGRES_PASSWORD"));
	const database = encodeURIComponent(requiredEnv("POSTGRES_DB"));
	const host = process.env.POSTGRES_HOST ?? "db";
	const port = process.env.POSTGRES_PORT ?? "5432";

	return `postgres://${user}:${password}@${host}:${port}/${database}`;
};

export const createDatabase = (connectionString = getDatabaseUrl()) => {
	const client = new SQL({ url: connectionString });
	const db = drizzle(client, { schema });
	return { db, client };
};

export type Database = ReturnType<typeof createDatabase>["db"];

let cached: ReturnType<typeof createDatabase> | null = null;

export const getDatabase = (): ReturnType<typeof createDatabase> => {
	cached ??= createDatabase();
	return cached;
};

export const query = async <T>(text: string, params: unknown[] = []): Promise<T[]> => {
	const { client } = getDatabase();
	return (await client.unsafe<T[]>(text, params)) as unknown as T[];
};
