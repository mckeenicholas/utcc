import { getRecords, getSessions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [sessions, initialRecords] = await Promise.all([getSessions(), getRecords([], [])]);
	return { sessions, initialRecords };
};
