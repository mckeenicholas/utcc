import { error } from "@sveltejs/kit";
import { getCompetitionScrambles } from "#lib/server/scramble-data.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const competitionId = Number(params.compid);
	if (!Number.isSafeInteger(competitionId)) {
		error(404, "Competition not found");
	}
	return {
		competitionId,
		initialScrambles: await getCompetitionScrambles(competitionId),
	};
};
