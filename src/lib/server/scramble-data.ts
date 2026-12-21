import { and, asc, eq } from "drizzle-orm";
import type { CompetitionScrambleSets, ScrambleResponse, WCAEvent } from "../types";
import { getDatabase } from "./db/client";
import { competition, scramble, scrambleSet } from "./db/schema";

export const getCompetitionScrambles = async (competitionId: number): Promise<CompetitionScrambleSets> => {
	const { db } = getDatabase();
	const rows = await db
		.select({
			id: scrambleSet.id,
			event: scrambleSet.event,
			round: scrambleSet.round,
			scramble_set: scrambleSet.scramble_set,
			visible: scrambleSet.visible,
		})
		.from(scrambleSet)
		.where(eq(scrambleSet.competition_id, competitionId))
		.orderBy(asc(scrambleSet.event), asc(scrambleSet.round), asc(scrambleSet.scramble_set));

	const events = new Map<WCAEvent, Map<number, CompetitionScrambleSets[number]["rounds"][number]["sets"]>>();
	for (const row of rows) {
		const event = row.event as WCAEvent;
		const rounds = events.get(event) ?? new Map();
		const sets = rounds.get(row.round) ?? [];
		sets.push({
			id: row.id,
			scramble_set: row.scramble_set,
			visible: row.visible,
		});
		rounds.set(row.round, sets);
		events.set(event, rounds);
	}

	return [...events.entries()].map(([event, rounds]) => ({
		event,
		rounds: [...rounds.entries()].map(([round, sets]) => ({ round, sets })),
	}));
};

export const getScrambleSet = async (competitionId: number, setId: number): Promise<ScrambleResponse | null> => {
	const { db } = getDatabase();
	const rows = await db
		.select({
			competition: competition.name,
			event: scrambleSet.event,
			round: scrambleSet.round,
			scramble_set: scrambleSet.scramble_set,
			scramble_id: scramble.id,
			scramble_num: scramble.scramble_num,
			scramble: scramble.scramble,
		})
		.from(scramble)
		.innerJoin(scrambleSet, eq(scramble.scramble_set_id, scrambleSet.id))
		.innerJoin(competition, eq(scrambleSet.competition_id, competition.id))
		.where(and(eq(scrambleSet.id, setId), eq(scrambleSet.competition_id, competitionId)))
		.orderBy(asc(scramble.scramble_num));
	if (rows.length === 0) {
		return null;
	}
	const first = rows[0]!;
	return {
		competition: first.competition,
		event: first.event as WCAEvent,
		round: first.round,
		scramble_set: first.scramble_set,
		scrambles: rows.map((row) => ({
			id: row.scramble_id,
			scramble_set: setId,
			scramble_num: row.scramble_num,
			scramble: row.scramble,
		})),
	};
};
