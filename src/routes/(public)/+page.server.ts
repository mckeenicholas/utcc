import { getCompetitions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [latestData, upcomingData] = await Promise.all([
		getCompetitions({ hasResults: true }),
		getCompetitions({ upcoming: true }),
	]);
	const latestCompetition =
		latestData.results.find((competition) => competition.events.length > 0 || competition.has_results) ?? null;
	return {
		latestCompetition,
		upcomingCompetitions: upcomingData.results,
	};
};
