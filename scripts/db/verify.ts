import { createDatabase } from "../../src/lib/server/db/client";
import { calculateSingleAndAverage } from "../../src/lib/server/results";
import { log, logError } from "./util";

const DOMAIN_TABLES = [
	"users_person",
	"results_competitionsession",
	"results_competition",
	"results_result",
	"scrambles_scrambleset",
	"scrambles_scramble",
] as const;

const REQUIRED_TABLES = [...DOMAIN_TABLES, "app_user", "app_session"];

interface ResultRow {
	id: number;
	event: string;
	time1: number;
	time2: number;
	time3: number;
	time4: number;
	time5: number;
	single: number | null;
	average: number | null;
}

const main = async () => {
	const { client } = createDatabase();
	const failures: string[] = [];

	try {
		const tableRows = (await client`
			SELECT table_name
			FROM information_schema.tables
			WHERE table_schema = 'public'
		`) as { table_name: string }[];
		const existingTables = new Set(tableRows.map((row) => row.table_name));

		for (const table of REQUIRED_TABLES) {
			if (!existingTables.has(table)) {
				failures.push(`Missing required table: ${table}`);
			}
		}

		if (failures.length > 0) {
			for (const failure of failures) {
				logError(failure);
			}
			process.exitCode = 1;
			return;
		}

		log("Row counts:");
		for (const table of DOMAIN_TABLES) {
			const [row] = (await client.unsafe(`SELECT COUNT(*)::int AS count FROM "${table}"`)) as { count: number }[];
			log(`  ${table}: ${row?.count ?? 0}`);
		}

		// Recompute single/average from raw times and compare with stored values.
		const results = (await client`
			SELECT id, event, time1, time2, time3, time4, time5, single, average
			FROM results_result
			ORDER BY id
		`) as ResultRow[];

		const mismatches: string[] = [];
		for (const row of results) {
			const calculated = calculateSingleAndAverage(row.event, {
				time1: row.time1,
				time2: row.time2,
				time3: row.time3,
				time4: row.time4,
				time5: row.time5,
			});

			if (calculated.single !== row.single || calculated.average !== row.average) {
				mismatches.push(
					`result id=${row.id}: stored single=${row.single} average=${row.average}, ` +
						`calculated single=${calculated.single} average=${calculated.average}`,
				);
			}
		}

		if (mismatches.length > 0) {
			failures.push(`${mismatches.length} result(s) have mismatched single/average values`);
			for (const mismatch of mismatches.slice(0, 20)) {
				logError(`  ${mismatch}`);
			}
			if (mismatches.length > 20) {
				logError(`  ...and ${mismatches.length - 20} more`);
			}
		} else {
			log(`Verified single/average for ${results.length} results.`);
		}

		// Keep identity/serial sequences ahead of the data after any manual ID imports.
		for (const table of DOMAIN_TABLES) {
			const [row] = (await client.unsafe(
				`SELECT MAX(id) AS max_id, pg_get_serial_sequence('${table}', 'id') AS seq FROM "${table}"`,
			)) as { max_id: number | string | null; seq: string | null }[];
			if (row?.seq && row.max_id !== null && row.max_id !== undefined) {
				await client`SELECT setval(${row.seq}::regclass, ${Number(row.max_id)}, true)`;
			}
		}
		log("Sequences synchronized.");

		const [userRow] = (await client`
			SELECT COUNT(*)::int AS count FROM app_user WHERE is_active
		`) as { count: number }[];
		const activeUsers = userRow?.count ?? 0;

		if (activeUsers === 0) {
			if (existingTables.has("auth_user")) {
				const [legacyRow] = (await client`
					SELECT COUNT(*)::int AS count
					FROM auth_user
					WHERE is_active AND (is_staff OR is_superuser)
				`) as { count: number }[];
				if ((legacyRow?.count ?? 0) > 0) {
					failures.push("Legacy admin users exist but none were imported into app_user");
				}
			}
			log("Warning: no active app_user rows. Create one with `bun run db:create-admin <username>`.");
		} else {
			log(`Active admin users: ${activeUsers}`);
		}

		if (failures.length > 0) {
			for (const failure of failures) {
				logError(failure);
			}
			process.exitCode = 1;
			return;
		}

		log("Database verification passed.");
	} finally {
		await client.close();
	}
};

try {
	await main();
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
