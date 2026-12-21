import { getCompetitionResults, getCompetitions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [results, competitions] = await Promise.all([
		getCompetitionResults(null),
		getCompetitions({ hasResults: true }),
	]);
	return {
		results,
		competitionList: competitions.results
			.filter((competition) => competition.events.length > 0 || competition.has_results)
			.slice(0, 10),
	};
};
