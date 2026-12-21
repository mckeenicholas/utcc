import { error, isHttpError } from "@sveltejs/kit";
import { and, eq, inArray, max as sqlMax, sql } from "drizzle-orm";
import { RESULT_EVENT_SET, SCRAMBLE_NUMS, STUDENT_DESIGNATOR_SET } from "./constants";
import { getDatabase } from "./db/client";
import { competition, competitionSession, person, result, scramble, scrambleSet } from "./db/schema";
import { getCompetitionById } from "./queries";
import { calculateSingleAndAverage } from "./results";
import { generateScrambles } from "./scramble/generate";

const validateName = (name: string, label = "Name"): string => {
	const trimmed = name.trim();
	if (!trimmed) {
		error(400, `${label} cannot be empty`);
	}
	if (trimmed.length > 255) {
		error(400, `${label} is too long`);
	}
	return trimmed;
};

const validateDesignator = (value: string): string => {
	if (!STUDENT_DESIGNATOR_SET.has(value)) {
		error(400, "Invalid student designation");
	}
	return value;
};

const validateDate = (value: string): string => {
	if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
		error(400, "Invalid date");
	}
	return value;
};

const asInt = (value: unknown, label: string, min: number, max = Number.MAX_SAFE_INTEGER): number => {
	if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
		error(400, `Invalid ${label}`);
	}
	return value;
};

export interface PersonInput {
	name: string;
	student_designator: string;
}

export const createPerson = async (input: PersonInput) => {
	const name = validateName(input.name);
	const designator = validateDesignator(input.student_designator);
	const { db } = getDatabase();
	const [row] = await db
		.insert(person)
		.values({ name, student_designator: designator })
		.returning({ id: person.id, name: person.name, student_designator: person.student_designator });
	return row;
};

export const updatePerson = async (id: number, input: PersonInput) => {
	const name = validateName(input.name);
	const designator = validateDesignator(input.student_designator);
	const { db } = getDatabase();
	const [row] = await db
		.update(person)
		.set({ name, student_designator: designator })
		.where(eq(person.id, id))
		.returning({ id: person.id, name: person.name, student_designator: person.student_designator });
	if (!row) {
		error(404, "Person not found");
	}
	return row;
};

export const deletePerson = async (id: number) => {
	const { db } = getDatabase();
	const deleted = await db.transaction(async (tx) => {
		await tx.delete(result).where(eq(result.person_id, id));
		const rows = await tx.delete(person).where(eq(person.id, id)).returning({ id: person.id });
		return rows.length;
	});
	if (deleted === 0) {
		error(404, "Person not found");
	}
	return { ok: true };
};

export interface SessionInput {
	name: string;
	start_date: string;
}

const sessionColumns = {
	id: competitionSession.id,
	name: competitionSession.name,
	start_date: competitionSession.start_date,
};

export const createSession = async (input: SessionInput) => {
	const name = validateName(input.name, "Session name");
	const startDate = validateDate(input.start_date);
	const { db } = getDatabase();
	const [row] = await db.insert(competitionSession).values({ name, start_date: startDate }).returning(sessionColumns);
	return row;
};

export const updateSession = async (id: number, input: SessionInput) => {
	const name = validateName(input.name, "Session name");
	const startDate = validateDate(input.start_date);
	const { db } = getDatabase();
	const [row] = await db
		.update(competitionSession)
		.set({ name, start_date: startDate })
		.where(eq(competitionSession.id, id))
		.returning(sessionColumns);
	if (!row) {
		error(404, "Session not found");
	}
	return row;
};

export const deleteSession = async (id: number) => {
	const { db } = getDatabase();
	const deleted = await db.transaction(async (tx) => {
		await tx.update(competition).set({ session_id: null }).where(eq(competition.session_id, id));
		const rows = await tx
			.delete(competitionSession)
			.where(eq(competitionSession.id, id))
			.returning({ id: competitionSession.id });
		return rows.length;
	});
	if (deleted === 0) {
		error(404, "Session not found");
	}
	return { ok: true };
};

export interface CompetitionInput {
	name: string;
	date: string;
	session: number | null;
	student_designator: string;
}

const normalizeSessionId = (value: number | null | undefined): number | null => {
	if (value === null || value === undefined) {
		return null;
	}
	return asInt(value, "session", 1);
};

const validateCompetitionInput = (input: CompetitionInput) => ({
	name: validateName(input.name, "Competition name"),
	date: validateDate(input.date),
	session: normalizeSessionId(input.session),
	student_designator: validateDesignator(input.student_designator),
});

const runCompetitionWrite = async <T>(write: () => Promise<T>): Promise<T> => {
	try {
		return await write();
	} catch {
		error(400, "Invalid competition data");
	}
};

export const createCompetition = async (input: CompetitionInput) => {
	const { db } = getDatabase();
	const data = validateCompetitionInput(input);
	const row = await runCompetitionWrite(async () => {
		const [created] = await db
			.insert(competition)
			.values({
				name: data.name,
				date: data.date,
				session_id: data.session,
				student_designator: data.student_designator,
			})
			.returning({ id: competition.id });
		return created ?? null;
	});
	if (!row) {
		error(500, "Failed to load created competition");
	}
	const created = await getCompetitionById(row.id);
	if (!created) {
		error(500, "Failed to load created competition");
	}
	return created;
};

export const updateCompetition = async (id: number, input: CompetitionInput) => {
	const { db } = getDatabase();
	const data = validateCompetitionInput(input);
	const row = await runCompetitionWrite(async () => {
		const [updated] = await db
			.update(competition)
			.set({
				name: data.name,
				date: data.date,
				session_id: data.session,
				student_designator: data.student_designator,
			})
			.where(eq(competition.id, id))
			.returning({ id: competition.id });
		return updated ?? null;
	});
	if (!row) {
		error(404, "Competition not found");
	}
	const updated = await getCompetitionById(id);
	if (!updated) {
		error(404, "Competition not found");
	}
	return updated;
};

export const deleteCompetition = async (id: number) => {
	const { db } = getDatabase();
	const deleted = await db.transaction(async (tx) => {
		const setIds = tx.select({ id: scrambleSet.id }).from(scrambleSet).where(eq(scrambleSet.competition_id, id));
		await tx.delete(scramble).where(inArray(scramble.scramble_set_id, setIds));
		await tx.delete(scrambleSet).where(eq(scrambleSet.competition_id, id));
		await tx.delete(result).where(eq(result.competition_id, id));
		const rows = await tx.delete(competition).where(eq(competition.id, id)).returning({ id: competition.id });
		return rows.length;
	});
	if (deleted === 0) {
		error(404, "Competition not found");
	}
	return { ok: true };
};

export interface ResultInput {
	id?: number | null;
	person: number;
	competition: number;
	event: string;
	round: number;
	time1: number;
	time2: number;
	time3: number;
	time4: number;
	time5: number;
}

export const saveResult = async (input: ResultInput) => {
	const personId = asInt(input.person, "person", 1);
	const competitionId = asInt(input.competition, "competition", 1);
	const round = asInt(input.round, "round", 1);
	if (!RESULT_EVENT_SET.has(input.event)) {
		error(400, "Invalid event");
	}
	const times = {
		time1: asInt(input.time1, "time1", -2),
		time2: asInt(input.time2, "time2", -2),
		time3: asInt(input.time3, "time3", -2),
		time4: asInt(input.time4, "time4", -2),
		time5: asInt(input.time5, "time5", -2),
	};
	const { single, average } = calculateSingleAndAverage(input.event, times);
	const values = {
		person_id: personId,
		competition_id: competitionId,
		event: input.event,
		round,
		time1: times.time1,
		time2: times.time2,
		time3: times.time3,
		time4: times.time4,
		time5: times.time5,
		single,
		average,
	};
	const { db } = getDatabase();

	try {
		if (input.id) {
			const id = asInt(input.id, "id", 1);
			const [row] = await db.update(result).set(values).where(eq(result.id, id)).returning({ id: result.id });
			if (!row) {
				error(404, "Result not found");
			}
			return { id: row.id, single, average };
		}

		const [row] = await db
			.insert(result)
			.values(values)
			.onConflictDoUpdate({
				target: [result.person_id, result.competition_id, result.event, result.round],
				set: {
					time1: sql`excluded.time1`,
					time2: sql`excluded.time2`,
					time3: sql`excluded.time3`,
					time4: sql`excluded.time4`,
					time5: sql`excluded.time5`,
					single: sql`excluded.single`,
					average: sql`excluded.average`,
				},
			})
			.returning({ id: result.id });
		return { id: row.id, single, average };
	} catch (error_) {
		if (isHttpError(error_)) {
			throw error_;
		}
		error(400, "Error creating or updating result.");
	}
};

export const deleteResult = async (id: number) => {
	const resultId = asInt(id, "id", 1);
	const { db } = getDatabase();
	const rows = await db.delete(result).where(eq(result.id, resultId)).returning({ id: result.id });
	if (!rows[0]) {
		error(404, "Result not found");
	}
	return { ok: true };
};

export interface GenerateScramblesInput {
	competitionId: number;
	event: string;
	round: number;
	count: number;
	numSets: number;
}

export const generateScrambleSets = async (input: GenerateScramblesInput) => {
	const competitionId = asInt(input.competitionId, "competitionId", 1);
	const round = asInt(input.round, "round", 1);
	const count = asInt(input.count, "count", 1, 7);
	const numSets = asInt(input.numSets, "numSets", 1);
	if (!RESULT_EVENT_SET.has(input.event) || input.event === "fto") {
		error(400, `Scrambles are not supported for event ${input.event}`);
	}
	if (numSets * count > 100) {
		error(400, "numSets * count must be at most 100");
	}

	const { db } = getDatabase();
	const [competitionRow] = await db
		.select({ id: competition.id })
		.from(competition)
		.where(eq(competition.id, competitionId))
		.limit(1);
	if (!competitionRow) {
		error(404, "Competition not found");
	}

	let generated: string[] = [];
	try {
		generated = await generateScrambles(input.event, numSets * count);
	} catch (error_) {
		const message = error_ instanceof Error ? error_.message : String(error_);
		error(503, `Failed to generate scrambles: ${message}`);
	}

	const scrambleNums = SCRAMBLE_NUMS.slice(0, count);
	return db.transaction(async (tx) => {
		await tx.execute(
			sql`SELECT pg_advisory_xact_lock(hashtext(${`scramble:${competitionId}:${input.event}:${round}`}))`,
		);
		const [maxRow] = await tx
			.select({ maxSet: sqlMax(scrambleSet.scramble_set) })
			.from(scrambleSet)
			.where(
				and(
					eq(scrambleSet.competition_id, competitionId),
					eq(scrambleSet.event, input.event),
					eq(scrambleSet.round, round),
				),
			);
		const nextSetNumber = Number(maxRow?.maxSet ?? 0) + 1;
		const createdSets: {
			id: number;
			competition_id: number;
			event: string;
			round: number;
			scramble_set: number;
			visible: boolean;
		}[] = [];

		for (let setIndex = 0; setIndex < numSets; setIndex++) {
			const [setRow] = await tx
				.insert(scrambleSet)
				.values({
					competition_id: competitionId,
					event: input.event,
					round,
					scramble_set: nextSetNumber + setIndex,
					visible: false,
				})
				.returning({
					id: scrambleSet.id,
					competition_id: scrambleSet.competition_id,
					event: scrambleSet.event,
					round: scrambleSet.round,
					scramble_set: scrambleSet.scramble_set,
					visible: scrambleSet.visible,
				});
			createdSets.push(setRow);
			await tx.insert(scramble).values(
				scrambleNums.map((scrambleNum, scrambleIndex) => ({
					scramble_set_id: setRow.id,
					scramble_num: scrambleNum,
					scramble: generated[setIndex * count + scrambleIndex] ?? "",
				})),
			);
		}
		return createdSets;
	});
};

export const deleteScrambleSet = async (competitionId: number, setId: number) => {
	const compId = asInt(competitionId, "competitionId", 1);
	const id = asInt(setId, "setId", 1);
	const { db } = getDatabase();
	const deleted = await db.transaction(async (tx) => {
		const [set] = await tx
			.select({ id: scrambleSet.id })
			.from(scrambleSet)
			.where(and(eq(scrambleSet.id, id), eq(scrambleSet.competition_id, compId)))
			.limit(1);
		if (!set) {
			return 0;
		}
		await tx.delete(scramble).where(eq(scramble.scramble_set_id, id));
		await tx.delete(scrambleSet).where(and(eq(scrambleSet.id, id), eq(scrambleSet.competition_id, compId)));
		return 1;
	});
	return { deleted };
};

export const setScrambleVisibility = async (competitionId: number, setId: number, visibility: boolean) => {
	const compId = asInt(competitionId, "competitionId", 1);
	const id = asInt(setId, "setId", 1);
	if (typeof visibility !== "boolean") {
		error(400, "Field 'visibility' must be a boolean");
	}
	const { db } = getDatabase();
	const rows = await db
		.update(scrambleSet)
		.set({ visible: visibility })
		.where(and(eq(scrambleSet.id, id), eq(scrambleSet.competition_id, compId)))
		.returning({ id: scrambleSet.id });
	return { updated: rows.length };
};
