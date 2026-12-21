import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import path from "node:path";
import { getDatabaseUrl } from "../../src/lib/server/db/client";
import { log } from "./util";

const MIGRATION_LOCK_KEY = 20_250_601;

const main = async () => {
	const migrationsFolder = path.resolve(import.meta.dir, "../../drizzle");
	const sql = new SQL({ url: getDatabaseUrl() });
	const reserved = await sql.reserve();

	try {
		await reserved`SELECT pg_advisory_lock(${MIGRATION_LOCK_KEY})`;
		log("Running database migrations...");

		const db = drizzle(reserved);
		await migrate(db, { migrationsFolder });

		log("Database migrations complete.");
	} finally {
		try {
			await reserved`SELECT pg_advisory_unlock(${MIGRATION_LOCK_KEY})`;
		} finally {
			await reserved.release();
			await sql.close();
		}
	}
};

try {
	await main();
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
