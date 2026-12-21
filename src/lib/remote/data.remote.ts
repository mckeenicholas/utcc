import {
	type CompetitionQuery,
	getCompetitionResults,
	getCompetitions,
	getCompetitionsBySession,
	getPersonProfile,
	getPersonsPage,
	getRankings,
	getRecords,
	getSessions,
	type RankingQuery,
	searchPersons,
} from "#lib/server/queries.js";
import { protectedQuery, publicQuery } from "#lib/server/remote-auth.js";
import { getCompetitionScrambles, getScrambleSet } from "#lib/server/scramble-data.js";

export const listCompetitions = publicQuery("unchecked", (input: CompetitionQuery) => getCompetitions(input));

export const listPersons = publicQuery("unchecked", (page: number) => getPersonsPage(page));

export const listSessions = publicQuery(() => getSessions());

export const searchUsers = publicQuery("unchecked", (nameQuery: string) => searchPersons(nameQuery));

export const competitionResults = publicQuery(
	"unchecked",
	(input: { competitionId: number | null; sessionIds?: string[] }) =>
		getCompetitionResults(input.competitionId, input.sessionIds ?? []),
);

export const records = publicQuery("unchecked", (input: { sessionIds: string[]; statuses: string[] }) =>
	getRecords(input.sessionIds, input.statuses),
);

export const rankings = publicQuery("unchecked", (input: RankingQuery) => getRankings(input));

export const personProfile = publicQuery("unchecked", (input: { personId: number; sessionIds: string[] }) =>
	getPersonProfile(input.personId, input.sessionIds),
);

export const sessionCompetitions = publicQuery("unchecked", (sessionId: number) => getCompetitionsBySession(sessionId));

export const adminCompetitionScrambles = protectedQuery((competitionId: number) =>
	getCompetitionScrambles(competitionId),
);

export const adminScrambleSet = protectedQuery((input: { competitionId: number; setId: number }) =>
	getScrambleSet(input.competitionId, input.setId),
);
