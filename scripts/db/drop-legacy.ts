import { createDatabase } from "../../src/lib/server/db/client";
import { log, logError } from "./util";

// Ordered so foreign-key dependents are dropped before the tables they reference.
const LEGACY_TABLES = [
	"django_admin_log",
	"auth_user_user_permissions",
	"auth_user_groups",
	"auth_group_permissions",
	"auth_permission",
	"auth_group",
	"django_content_type",
	"auth_user",
	"django_session",
	"django_migrations",
] as const;

const main = async () => {
	if (!process.argv.includes("--yes") || process.env.ALLOW_DROP_LEGACY !== "1") {
		logError("Refusing to drop legacy tables.");
		logError("Re-run with `--yes` and ALLOW_DROP_LEGACY=1 once the Django app is retired.");
		process.exitCode = 1;
		return;
	}

	const { client } = createDatabase();
	try {
		const [userRow] = (await client`
			SELECT COUNT(*)::int AS count FROM app_user WHERE is_active
		`) as { count: number }[];
		if ((userRow?.count ?? 0) === 0) {
			throw new Error("No active app_user rows; refusing to drop legacy auth tables");
		}

		const tableRows = (await client`
			SELECT table_name
			FROM information_schema.tables
			WHERE table_schema = 'public'
		`) as { table_name: string }[];
		const existing = new Set(tableRows.map((row) => row.table_name));
		const toDrop = LEGACY_TABLES.filter((table) => existing.has(table));

		if (toDrop.length === 0) {
			log("No legacy Django tables found; nothing to drop.");
			return;
		}

		log(`Dropping legacy tables: ${toDrop.join(", ")}`);
		await client.begin(async (tx) => {
			for (const table of toDrop) {
				await tx.unsafe(`DROP TABLE "${table}"`);
			}
		});

		const remainingRows = (await client`
			SELECT tablename
			FROM pg_tables
			WHERE schemaname = 'public'
			ORDER BY tablename
		`) as { tablename: string }[];
		log(`Remaining public tables: ${remainingRows.map((row) => row.tablename).join(", ")}`);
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
