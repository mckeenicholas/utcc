import type { CompetitionResults, PersonResult, StudentStatus, WCAEvent } from "./types";
import { isSinglePrimaryEvent } from "./utils";

export const filterResultsByStudentStatus = (
	results: CompetitionResults | null,
	statuses: StudentStatus,
): CompetitionResults | null => {
	if (!results || statuses.length === 0) {
		return results;
	}

	return {
		...results,
		results: results.results
			.map((event) => ({
				...event,
				rounds: event.rounds
					.map((round) => ({
						...round,
						results: round.results.filter((result) => statuses.includes(result.student_designator)),
					}))
					.filter((round) => round.results.length > 0),
			}))
			.filter((event) => event.rounds.length > 0),
	};
};

// Assigns competition-style ranks: equal primary results share a rank.
export const rankResults = <T extends PersonResult>(results: T[], event?: WCAEvent): (T & { rank: number })[] => {
	let previousValue: number | null = null;
	let rank = 0;

	return results.map((result, index) => {
		const value = event && isSinglePrimaryEvent(event) ? result.single : result.average;
		if (index === 0 || value !== previousValue) {
			rank = index + 1;
		}
		previousValue = value;
		return { ...result, rank };
	});
};
