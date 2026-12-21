import { error } from "@sveltejs/kit";
import { getCompetitionResults } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const competitionId = Number(params.compid);
	const results = Number.isSafeInteger(competitionId) ? await getCompetitionResults(competitionId) : null;
	if (!results) {
		error(404, "Competition not found");
	}
	return { competitionResults: results, compId: competitionId };
};
