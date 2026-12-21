import { getRankings, getSessions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [sessions, initialRankings] = await Promise.all([
		getSessions(),
		getRankings({ event: "333", type: "single", all: false, page: 1 }),
	]);
	return { sessions, initialRankings };
};
