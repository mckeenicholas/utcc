import { and, eq, gt, lte } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { getDatabase } from "./db/client";
import { appSession, appUser } from "./db/schema";
import type { Cookies } from "@sveltejs/kit";

export const SESSION_COOKIE = "utcc_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

export interface SessionUser {
	id: number;
	username: string;
}

export const getUserForToken = async (token: string): Promise<SessionUser | null> => {
	const { db } = getDatabase();
	const sessionId = hashToken(token);
	const now = new Date();
	const [row] = await db
		.select({ id: appUser.id, username: appUser.username })
		.from(appSession)
		.innerJoin(appUser, eq(appSession.user_id, appUser.id))
		.where(and(eq(appSession.id, sessionId), gt(appSession.expires_at, now), eq(appUser.is_active, true)))
		.limit(1);
	if (!row) {
		await db.delete(appSession).where(and(eq(appSession.id, sessionId), lte(appSession.expires_at, now)));
		return null;
	}
	return row;
};

export const createSession = async (userId: number, cookies: Cookies, secure: boolean): Promise<void> => {
	const { db } = getDatabase();
	const token = randomBytes(32).toString("base64url");
	const sessionId = hashToken(token);
	const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
	await db.insert(appSession).values({ id: sessionId, user_id: userId, expires_at: expiresAt });
	await db.delete(appSession).where(lte(appSession.expires_at, new Date()));
	cookies.set(SESSION_COOKIE, token, {
		path: "/",
		httpOnly: true,
		sameSite: "lax",
		secure,
		maxAge: Math.floor(SESSION_DURATION_MS / 1000),
	});
};

export const destroySession = async (cookies: Cookies): Promise<void> => {
	const token = cookies.get(SESSION_COOKIE);
	if (token) {
		const { db } = getDatabase();
		await db.delete(appSession).where(eq(appSession.id, hashToken(token)));
	}
	cookies.delete(SESSION_COOKIE, { path: "/" });
};
