import { getCompetitions, getSessions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [initialCompetitions, sessions] = await Promise.all([getCompetitions({ page: 1 }), getSessions()]);
	return { initialCompetitions, sessions };
};
