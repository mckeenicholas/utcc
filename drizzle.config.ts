import { defineConfig } from "drizzle-kit";

const databaseUrl =
	process.env.DATABASE_URL ??
	`postgres://${encodeURIComponent(process.env.POSTGRES_USER ?? "utcc_user")}:${encodeURIComponent(
		process.env.POSTGRES_PASSWORD ?? "",
	)}@${process.env.POSTGRES_HOST ?? "db"}:${process.env.POSTGRES_PORT ?? "5432"}/${encodeURIComponent(
		process.env.POSTGRES_DB ?? "utcc_db",
	)}`;

export default defineConfig({
	schema: "./src/lib/server/db/schema.ts",
	out: "./drizzle",
	dialect: "postgresql",
	dbCredentials: {
		url: databaseUrl,
	},
});
