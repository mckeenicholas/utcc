import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import path from "node:path";
import { getDatabaseUrl } from "../../src/lib/server/db/client";
import { calculateSingleAndAverage } from "../../src/lib/server/results";
import { log } from "./util";

const MIGRATION_LOCK_KEY = 20_250_601;

interface UnpopulatedResult {
	id: number;
	event: string;
	time1: number;
	time2: number;
	time3: number;
	time4: number;
	time5: number;
}

// Legacy rows created before single/average were introduced may have NULL values.
// Populate those columns from the raw attempts; verify.ts still checks for drift.
const backfillSingleAndAverage = async (connection: SQL) => {
	const rows = (await connection`
		SELECT id, event, time1, time2, time3, time4, time5
		FROM results_result
		WHERE single IS NULL OR average IS NULL
	`) as UnpopulatedResult[];

	for (const row of rows) {
		const { single, average } = calculateSingleAndAverage(row.event, row);
		await connection`
			UPDATE results_result
			SET single = ${single}, average = ${average}
			WHERE id = ${row.id}
		`;
	}

	if (rows.length > 0) {
		log(`Backfilled single/average for ${rows.length} result(s).`);
	}
};

const main = async () => {
	const migrationsFolder = path.resolve(import.meta.dir, "../../drizzle");
	const sql = new SQL({ url: getDatabaseUrl() });
	const reserved = await sql.reserve();

	try {
		await reserved`SELECT pg_advisory_lock(${MIGRATION_LOCK_KEY})`;
		log("Running database migrations...");

		const db = drizzle(reserved);
		await migrate(db, { migrationsFolder });
		await backfillSingleAndAverage(reserved);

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
