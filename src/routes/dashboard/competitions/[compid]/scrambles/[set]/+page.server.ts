import { error } from "@sveltejs/kit";
import { getScrambleSet } from "#lib/server/scramble-data.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const competitionId = Number(params.compid);
	const setId = Number(params.set);
	if (!Number.isSafeInteger(competitionId) || !Number.isSafeInteger(setId)) {
		error(404, "Scramble set not found");
	}
	const scrambleSet = await getScrambleSet(competitionId, setId);
	if (!scrambleSet) {
		error(404, "Scramble set not found");
	}
	return { scrambleSet, competitionId, setId };
};
