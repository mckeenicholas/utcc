import { ARGON2ID, hashPassword } from "../../src/lib/server/auth";
import { createDatabase } from "../../src/lib/server/db/client";
import { appUser } from "../../src/lib/server/db/schema";
import { log, readPassword } from "./util";

const main = async () => {
	const username = (process.argv[2] ?? process.env.ADMIN_USERNAME ?? "").trim();
	if (!username) {
		throw new Error("Usage: bun run db:create-admin <username> (or set ADMIN_USERNAME)");
	}

	const password = process.env.ADMIN_PASSWORD ?? (await readPassword(`Password for ${username}: `));
	if (password.length < 8) {
		throw new Error("Password must be at least 8 characters long");
	}

	const { db, client } = createDatabase();
	try {
		const passwordHash = await hashPassword(password);
		const [user] = await db
			.insert(appUser)
			.values({
				username,
				password_hash: passwordHash,
				password_scheme: ARGON2ID,
				is_active: true,
			})
			.onConflictDoUpdate({
				target: appUser.username,
				set: {
					password_hash: passwordHash,
					password_scheme: ARGON2ID,
					is_active: true,
				},
			})
			.returning({ id: appUser.id, username: appUser.username });

		log(`Admin user "${user.username}" (id=${user.id}) is ready.`);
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
