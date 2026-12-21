import { error } from "@sveltejs/kit";
import { getCompetitionById, getSessions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const competitionId = Number(params.compid);
	if (!Number.isSafeInteger(competitionId)) {
		error(404, "Competition not found");
	}
	const [competition, sessions] = await Promise.all([getCompetitionById(competitionId), getSessions()]);
	if (!competition) {
		error(404, "Competition not found");
	}
	return { competition, sessions };
};
