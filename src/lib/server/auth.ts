import { eq } from "drizzle-orm";
import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import type { Database } from "./db/client";
import { appUser } from "./db/schema";

export const ARGON2ID = "argon2id";
export const DJANGO_PBKDF2 = "django_pbkdf2";

const DJANGO_PBKDF2_RE = /^pbkdf2_sha256\$(\d+)\$([^$]+)\$([^$]+)$/u;

export const verifyDjangoPassword = (storedHash: string, password: string): boolean => {
	const match = DJANGO_PBKDF2_RE.exec(storedHash);
	if (!match) {
		return false;
	}

	const iterations = Number(match[1]);
	const salt = match[2]!;
	const expected = Buffer.from(match[3]!, "base64");
	if (!Number.isSafeInteger(iterations) || iterations <= 0 || expected.length === 0) {
		return false;
	}

	const derived = pbkdf2Sync(password, salt, iterations, expected.length, "sha256");
	return derived.length === expected.length && timingSafeEqual(derived, expected);
};

export const hashPassword = (password: string): Promise<string> =>
	Bun.password.hash(password, { algorithm: "argon2id" });

export const verifyStoredPassword = async (
	password: string,
	passwordHash: string,
	passwordScheme: string,
): Promise<boolean> => {
	if (passwordScheme === DJANGO_PBKDF2) {
		return verifyDjangoPassword(passwordHash, password);
	}
	if (passwordScheme === ARGON2ID) {
		try {
			return await Bun.password.verify(password, passwordHash);
		} catch {
			return false;
		}
	}
	return false;
};

// Verifies a login against app_user. Successfully logging in with an imported
// Django hash upgrades the stored password to Bun.password's argon2id hash.
export const authenticateUser = async (
	db: Database,
	username: string,
	password: string,
): Promise<{ id: number; username: string } | null> => {
	const [user] = await db
		.select({
			id: appUser.id,
			username: appUser.username,
			password_hash: appUser.password_hash,
			password_scheme: appUser.password_scheme,
			is_active: appUser.is_active,
		})
		.from(appUser)
		.where(eq(appUser.username, username))
		.limit(1);

	if (!user?.is_active) {
		return null;
	}

	const valid = await verifyStoredPassword(password, user.password_hash, user.password_scheme);
	if (!valid) {
		return null;
	}

	if (user.password_scheme !== ARGON2ID) {
		const upgraded = await hashPassword(password);
		await db.update(appUser).set({ password_hash: upgraded, password_scheme: ARGON2ID }).where(eq(appUser.id, user.id));
	}

	return { id: user.id, username: user.username };
};
