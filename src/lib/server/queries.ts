import { and, asc, count as sqlCount, desc, eq, exists, inArray, notExists, type SQL, sql } from "drizzle-orm";
import type {
	Competition,
	CompetitionResults,
	EventResult,
	Paginated,
	PersonResultStudentStatus,
	ProfileEventResult,
	ProfileResponse,
	RecordInstance,
	RecordsApiResponse,
	Scramble,
	Session,
	StudentStatus,
	User,
	WCAEvent,
} from "../types";
import { PAGE_SIZE, STUDENT_DESIGNATOR_SET } from "./constants";
import { getDatabase, query } from "./db/client";
import { competition, competitionSession, person, result, scramble, scrambleSet } from "./db/schema";
import { compareResultRank, getTimes } from "./results";

interface RawCompetitionRow {
	id: number;
	name: string;
	date: string;
	session: number | null;
	session_name: string | null;
	student_designator: string;
}

class Params {
	values: unknown[] = [];

	add(value: unknown): string {
		this.values.push(value);
		return `$${this.values.length}`;
	}

	list(values: unknown[]): string {
		return values.map((value) => this.add(value)).join(", ");
	}
}

const parseIds = (values: string[]): number[] =>
	values.map(Number).filter((value) => Number.isSafeInteger(value) && value > 0);

const getPagination = (count: number, requestedPage = 1) => {
	const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
	const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), totalPages);
	return {
		page,
		offset: (page - 1) * PAGE_SIZE,
		next: page < totalPages ? `?page=${page + 1}` : null,
		previous: page > 1 ? `?page=${page - 1}` : null,
	};
};

interface PersonRow {
	id: number;
	name: string;
	student_designator: string;
}

const toUser = (row: PersonRow): User => ({
	id: row.id,
	name: row.name,
	student_designator: row.student_designator,
	sessions: [],
});

interface SessionRow {
	id: number;
	name: string;
	start_date: string;
}

const toSession = (row: SessionRow): Session => ({
	id: row.id,
	name: row.name,
	start_date: row.start_date,
});

export const mapStudentStatuses = (statuses: StudentStatus): string[] => {
	const mapped = new Set<string>();
	for (const status of statuses) {
		if (status === "1" || status === "uoft") {
			mapped.add("UTSG");
			mapped.add("UTM");
			mapped.add("UTSC");
		} else if (status === "0" || status === "non-uoft") {
			mapped.add("Non-UofT");
		} else if (STUDENT_DESIGNATOR_SET.has(status)) {
			mapped.add(status);
		}
	}
	return [...mapped];
};

const mapEventsByCompetition = async (competitionIds: number[]): Promise<Map<number, string[]>> => {
	const map = new Map<number, string[]>();
	if (competitionIds.length === 0) {
		return map;
	}
	const { db } = getDatabase();
	const rows = await db
		.selectDistinct({ competition_id: result.competition_id, event: result.event })
		.from(result)
		.where(inArray(result.competition_id, competitionIds))
		.orderBy(asc(result.event));
	for (const row of rows) {
		const events = map.get(row.competition_id) ?? [];
		events.push(row.event);
		map.set(row.competition_id, events);
	}
	return map;
};

const toCompetition = (row: RawCompetitionRow, eventsMap: Map<number, string[]>): Competition => {
	const events = eventsMap.get(row.id) ?? [];
	return {
		id: row.id,
		name: row.name,
		date: row.date,
		events: events.toSorted() as WCAEvent[],
		session: row.session,
		session_name: row.session_name,
		student_designator: row.student_designator,
		has_results: events.length > 0,
	};
};

export interface CompetitionQuery {
	page?: number;
	sessionIds?: string[];
	studentDesignators?: string[];
	ordering?: string;
	upcoming?: boolean;
	hasResults?: boolean;
}

const ORDERING_MAP: Record<string, SQL> = {
	date: asc(competition.date),
	"-date": desc(competition.date),
	name: asc(competition.name),
	"-name": desc(competition.name),
	student_designator: asc(competition.student_designator),
	"-student_designator": desc(competition.student_designator),
};

const buildCompetitionWhere = (options: CompetitionQuery): SQL | undefined => {
	const { db } = getDatabase();
	const conditions: SQL[] = [];
	const sessionIds = parseIds(options.sessionIds ?? []);
	if (sessionIds.length > 0) {
		conditions.push(inArray(competition.session_id, sessionIds));
	}
	const designators = (options.studentDesignators ?? []).filter((value) => STUDENT_DESIGNATOR_SET.has(value));
	if (designators.length > 0) {
		conditions.push(inArray(competition.student_designator, designators));
	}
	const resultsSubquery = db.select({ id: result.id }).from(result).where(eq(result.competition_id, competition.id));
	if (options.hasResults === true) {
		conditions.push(exists(resultsSubquery));
	} else if (options.hasResults === false) {
		conditions.push(notExists(resultsSubquery));
	}
	if (options.upcoming === true) {
		conditions.push(sql`${competition.date} >= CURRENT_DATE`);
	} else if (options.upcoming === false) {
		conditions.push(sql`${competition.date} < CURRENT_DATE`);
	}
	return conditions.length > 0 ? and(...conditions) : undefined;
};

const competitionOrder = (options: CompetitionQuery): SQL[] => {
	const primary = options.ordering ? ORDERING_MAP[options.ordering] : undefined;
	if (primary) {
		return [primary, desc(competition.id)];
	}
	const dateOrder = options.upcoming === true ? asc(competition.date) : desc(competition.date);
	return [dateOrder, desc(competition.id)];
};

const competitionSelect = {
	id: competition.id,
	name: competition.name,
	date: competition.date,
	session: competition.session_id,
	session_name: competitionSession.name,
	student_designator: competition.student_designator,
};

export const getSessions = async (): Promise<Session[]> => {
	const { db } = getDatabase();
	const rows = await db
		.select({ id: competitionSession.id, name: competitionSession.name, start_date: competitionSession.start_date })
		.from(competitionSession)
		.orderBy(desc(competitionSession.start_date), desc(competitionSession.id));
	return rows.map((row) => toSession(row));
};

export const getCompetitions = async (options: CompetitionQuery = {}): Promise<Paginated<Competition>> => {
	const { db } = getDatabase();
	const where = buildCompetitionWhere(options);
	const [countRow] = await db.select({ count: sqlCount() }).from(competition).where(where);
	const total = countRow?.count ?? 0;
	const pagination = getPagination(total, options.page);
	const rows = await db
		.select(competitionSelect)
		.from(competition)
		.leftJoin(competitionSession, eq(competition.session_id, competitionSession.id))
		.where(where)
		.orderBy(...competitionOrder(options))
		.limit(PAGE_SIZE)
		.offset(pagination.offset);
	const eventsMap = await mapEventsByCompetition(rows.map((row) => row.id));
	const results = rows.map((row) => toCompetition(row, eventsMap));

	return {
		count: total,
		next: pagination.next,
		previous: pagination.previous,
		results,
	};
};

export const getCompetitionById = async (id: number): Promise<Competition | null> => {
	const { db } = getDatabase();
	const [row] = await db
		.select(competitionSelect)
		.from(competition)
		.leftJoin(competitionSession, eq(competition.session_id, competitionSession.id))
		.where(eq(competition.id, id))
		.limit(1);
	if (!row) {
		return null;
	}
	const eventsMap = await mapEventsByCompetition([id]);
	return toCompetition(row, eventsMap);
};

export const getCompetitionsBySession = async (sessionId: number): Promise<Competition[]> => {
	const { db } = getDatabase();
	const rows = await db
		.select(competitionSelect)
		.from(competition)
		.leftJoin(competitionSession, eq(competition.session_id, competitionSession.id))
		.where(eq(competition.session_id, sessionId))
		.orderBy(desc(competition.date), desc(competition.id));
	const eventsMap = await mapEventsByCompetition(rows.map((row) => row.id));
	return rows.map((row) => toCompetition(row, eventsMap));
};

export const getCompetitionResults = async (
	competitionId?: number | null,
	sessionIds: string[] = [],
): Promise<CompetitionResults | null> => {
	const { db } = getDatabase();
	let id = competitionId ?? null;
	const sessions = parseIds(sessionIds);

	if (id === null) {
		const hasResults = exists(
			db.select({ id: result.id }).from(result).where(eq(result.competition_id, competition.id)),
		);
		const [latest] = await db
			.select({ id: competition.id })
			.from(competition)
			.where(sessions.length > 0 ? inArray(competition.session_id, sessions) : undefined)
			.orderBy(desc(hasResults), desc(competition.date), desc(competition.id))
			.limit(1);
		if (!latest) {
			return null;
		}
		const { id: latestId } = latest;
		id = latestId;
	}

	const competitionRecord = await getCompetitionById(id);
	if (!competitionRecord) {
		return null;
	}

	const resultRows = await db
		.select({
			id: result.id,
			person: result.person_id,
			person_name: person.name,
			student_designator: person.student_designator,
			event: result.event,
			round: result.round,
			time1: result.time1,
			time2: result.time2,
			time3: result.time3,
			time4: result.time4,
			time5: result.time5,
			single: result.single,
			average: result.average,
		})
		.from(result)
		.innerJoin(person, eq(result.person_id, person.id))
		.where(eq(result.competition_id, id))
		.orderBy(asc(result.event), asc(result.round), asc(result.id));

	const grouped = new Map<string, Map<number, PersonResultStudentStatus[]>>();
	for (const row of resultRows) {
		const times = getTimes(row.event, row);
		const item: PersonResultStudentStatus = {
			id: row.id,
			person: row.person,
			person_name: row.person_name,
			student_designator: row.student_designator,
			times,
			single: Number(row.single),
			average: Number(row.average),
		};
		const rounds = grouped.get(row.event) ?? new Map<number, PersonResultStudentStatus[]>();
		const roundResults = rounds.get(row.round) ?? [];
		roundResults.push(item);
		rounds.set(row.round, roundResults);
		grouped.set(row.event, rounds);
	}

	const scrambleRows = await db
		.select({
			id: scrambleSet.id,
			event: scrambleSet.event,
			round: scrambleSet.round,
			scramble_set: scrambleSet.scramble_set,
			scramble_id: scramble.id,
			scramble_num: scramble.scramble_num,
			scramble: scramble.scramble,
		})
		.from(scrambleSet)
		.leftJoin(scramble, eq(scramble.scramble_set_id, scrambleSet.id))
		.where(and(eq(scrambleSet.competition_id, id), eq(scrambleSet.visible, true)))
		.orderBy(asc(scrambleSet.event), asc(scrambleSet.round), asc(scrambleSet.scramble_set), asc(scramble.scramble_num));

	const scrambleSets = new Map<
		string,
		{ scramble_set: number; scrambles: (Scramble & { scramble_set: number })[] }[]
	>();
	const scrambleSetMap = new Map<
		number,
		{ scramble_set: number; scrambles: (Scramble & { scramble_set: number })[] }
	>();
	for (const row of scrambleRows) {
		const setId = row.id;
		let set = scrambleSetMap.get(setId);
		if (!set) {
			set = { scramble_set: row.scramble_set, scrambles: [] };
			scrambleSetMap.set(setId, set);
			const key = `${row.event}:${row.round}`;
			const list = scrambleSets.get(key) ?? [];
			list.push(set);
			scrambleSets.set(key, list);
		}
		if (row.scramble_id !== null && row.scramble !== null && row.scramble_num !== null) {
			set.scrambles.push({
				id: row.scramble_id,
				scramble_set: setId,
				scramble_num: row.scramble_num,
				scramble: row.scramble,
			});
		}
	}

	const events: EventResult[] = [];
	for (const [event, roundsMap] of grouped) {
		const rounds = [...roundsMap.entries()]
			.toSorted(([a], [b]) => a - b)
			.map(([round, roundResults]) => ({
				round,
				results: roundResults.toSorted((a, b) =>
					compareResultRank(
						{ event, single: a.single, average: a.average },
						{ event, single: b.single, average: b.average },
					),
				),
				scramble_sets: scrambleSets.get(`${event}:${round}`) ?? [],
			}));
		events.push({ event: event as WCAEvent, rounds });
	}

	return { competition: competitionRecord, results: events };
};

interface RecordRow {
	event: WCAEvent;
	round: number;
	single: number;
	average: number;
	time1: number;
	time2: number;
	time3: number;
	time4: number;
	time5: number;
	person: number | string;
	person_name: string;
	competition_id: number | string;
	competition_name: string;
	rank: number;
}

const buildResultFilter = (p: Params, sessionIds: number[], statuses: string[]): string[] => {
	const conditions: string[] = [];
	if (sessionIds.length > 0) {
		conditions.push(`c.session_id IN (${p.list(sessionIds)})`);
	}
	const mapped = mapStudentStatuses(statuses);
	if (mapped.length > 0) {
		conditions.push(`p.student_designator IN (${p.list(mapped)})`);
	}
	return conditions;
};

const toRecordInstance = (row: RecordRow, field: "single" | "average"): RecordInstance => ({
	result: Number(row[field]),
	times_list: getTimes(row.event, row),
	person_name: row.person_name,
	person: Number(row.person),
	competition_name: row.competition_name,
	competition_id: Number(row.competition_id),
	rank: Number(row.rank),
});

export const getRecords = async (
	sessionIds: string[] = [],
	statuses: StudentStatus = [],
): Promise<RecordsApiResponse> => {
	const sessions = parseIds(sessionIds);
	const fetchBest = (field: "single" | "average") => {
		const p = new Params();
		const filters = buildResultFilter(p, sessions, statuses);
		const where = [`r.${field} > 0`, ...filters];
		return query<RecordRow>(
			`WITH ranked AS (
				SELECT r.event, r.round, r.single, r.average, r.time1, r.time2, r.time3, r.time4, r.time5,
				       r.person_id AS person, p.name AS person_name,
				       r.competition_id, c.name AS competition_name,
				       RANK() OVER (PARTITION BY r.event ORDER BY r.${field} ASC) AS rank
				FROM results_result r
				JOIN users_person p ON p.id = r.person_id
				JOIN results_competition c ON c.id = r.competition_id
				WHERE ${where.join(" AND ")}
			)
			SELECT * FROM ranked
			WHERE rank = 1
			ORDER BY event, ${field}, person_name, competition_id`,
			p.values,
		);
	};

	const averages = await fetchBest("average");
	const singles = await fetchBest("single");
	const records: RecordsApiResponse = {};

	for (const row of averages) {
		const entry = records[row.event] ?? {};
		entry.average ??= [];
		entry.average.push(toRecordInstance(row, "average"));
		records[row.event] = entry;
	}
	for (const row of singles) {
		const entry = records[row.event] ?? {};
		entry.single ??= [];
		entry.single.push(toRecordInstance(row, "single"));
		records[row.event] = entry;
	}
	return records;
};

export interface RankingQuery {
	event: string;
	type: "single" | "average";
	all?: boolean;
	page?: number;
	sessionIds?: string[];
	statuses?: StudentStatus;
}

const buildRankingWhere = (p: Params, options: RankingQuery): string[] => {
	const field = options.type;
	const eventParam = p.add(options.event);
	const conditions = [
		`r.event = ${eventParam}`,
		`r.${field} > 0`,
		...buildResultFilter(p, parseIds(options.sessionIds ?? []), options.statuses ?? []),
	];
	if (options.all) {
		return conditions;
	}
	return [
		...conditions,
		`r.id IN (
			SELECT best.id FROM (
				SELECT r2.id, ROW_NUMBER() OVER (PARTITION BY r2.person_id ORDER BY r2.${field} ASC, r2.id ASC) AS rn
				FROM results_result r2
				WHERE r2.event = ${eventParam} AND r2.${field} > 0
			) best WHERE best.rn = 1
		)`,
	];
};

export const getRankings = async (options: RankingQuery): Promise<Paginated<RecordInstance>> => {
	const field = options.type;
	const countParams = new Params();
	const countWhere = buildRankingWhere(countParams, options);
	const [countRow] = await query<{ count: number }>(
		`SELECT COUNT(*)::int AS count
		 FROM results_result r
		 JOIN users_person p ON p.id = r.person_id
		 JOIN results_competition c ON c.id = r.competition_id
		 WHERE ${countWhere.join(" AND ")}`,
		countParams.values,
	);
	const count = countRow?.count ?? 0;
	const pagination = getPagination(count, options.page);

	const p = new Params();
	const where = buildRankingWhere(p, options);
	const limit = p.add(PAGE_SIZE);
	const offset = p.add(pagination.offset);
	const rows = await query<RecordRow>(
		`SELECT r.event, r.round, r.single, r.average, r.time1, r.time2, r.time3, r.time4, r.time5,
		        r.person_id AS person, p.name AS person_name,
		        r.competition_id, c.name AS competition_name,
		        RANK() OVER (ORDER BY r.${field} ASC) AS rank
		 FROM results_result r
		 JOIN users_person p ON p.id = r.person_id
		 JOIN results_competition c ON c.id = r.competition_id
		 WHERE ${where.join(" AND ")}
		 ORDER BY r.${field} ASC, rank ASC, r.id ASC
		 LIMIT ${limit} OFFSET ${offset}`,
		p.values,
	);

	return {
		count,
		next: pagination.next,
		previous: pagination.previous,
		results: rows.map((row) => toRecordInstance(row, field)),
	};
};

export const getPersonProfile = async (
	personId: number,
	sessionIds: string[] = [],
): Promise<ProfileResponse | null> => {
	const { db } = getDatabase();
	const [personRow] = await db
		.select({ id: person.id, name: person.name, student_designator: person.student_designator })
		.from(person)
		.where(eq(person.id, personId))
		.limit(1);
	if (!personRow) {
		return null;
	}

	const personSessionResults = db
		.select({ id: result.id })
		.from(competition)
		.innerJoin(result, eq(result.competition_id, competition.id));
	const personSessionFilter = and(eq(competition.session_id, competitionSession.id), eq(result.person_id, personId));
	const personSessions = personSessionResults.where(personSessionFilter);
	const sessionRows = await db
		.select({
			id: competitionSession.id,
			name: competitionSession.name,
			start_date: competitionSession.start_date,
		})
		.from(competitionSession)
		.where(exists(personSessions))
		.orderBy(asc(competitionSession.start_date), asc(competitionSession.id));

	const conditions: SQL[] = [eq(result.person_id, personId)];
	const sessions = parseIds(sessionIds);
	if (sessions.length > 0) {
		conditions.push(inArray(competition.session_id, sessions));
	}
	const resultRows = await db
		.select({
			id: result.id,
			person: result.person_id,
			person_name: person.name,
			student_designator: person.student_designator,
			event: result.event,
			round: result.round,
			time1: result.time1,
			time2: result.time2,
			time3: result.time3,
			time4: result.time4,
			time5: result.time5,
			single: result.single,
			average: result.average,
			competition_id: competition.id,
			competition_name: competition.name,
			competition_date: competition.date,
			session_id: competition.session_id,
		})
		.from(result)
		.innerJoin(person, eq(result.person_id, person.id))
		.innerJoin(competition, eq(result.competition_id, competition.id))
		.where(and(...conditions))
		.orderBy(asc(result.event), desc(competition.date), asc(result.round), asc(result.id));

	const bestByEvent = new Map<string, { single: number; average: number }>();
	const eventMap = new Map<
		string,
		Map<
			number,
			{ id: number; name: string; date: string; rounds: ProfileEventResult["competitions"][number]["rounds"] }
		>
	>();

	for (const row of resultRows) {
		const best = bestByEvent.get(row.event) ?? {
			single: Number.POSITIVE_INFINITY,
			average: Number.POSITIVE_INFINITY,
		};
		if (row.single !== null && row.single > 0) {
			best.single = Math.min(best.single, row.single);
		}
		if (row.average !== null && row.average > 0) {
			best.average = Math.min(best.average, row.average);
		}
		bestByEvent.set(row.event, best);

		const competitionId = Number(row.competition_id);
		const competitionMap = eventMap.get(row.event) ?? new Map();
		let competitionGroup = competitionMap.get(competitionId);
		if (!competitionGroup) {
			competitionGroup = {
				id: competitionId,
				name: row.competition_name,
				date: row.competition_date,
				rounds: [],
			};
			competitionMap.set(competitionId, competitionGroup);
		}
		competitionGroup.rounds.push({
			round: Number(row.round),
			times: getTimes(row.event, row),
			single: Number(row.single),
			average: Number(row.average),
		});
		eventMap.set(row.event, competitionMap);
	}

	const records: ProfileResponse["records"] = {};
	for (const [event, best] of bestByEvent) {
		records[event as WCAEvent] = {
			single: Number.isFinite(best.single) ? best.single : null,
			average: Number.isFinite(best.average) ? best.average : null,
		};
	}

	const results: ProfileEventResult[] = [...eventMap.entries()].map(([event, competitionMap]) => ({
		event: event as WCAEvent,
		competitions: [...competitionMap.values()],
	}));

	return {
		person: {
			id: personRow.id,
			name: personRow.name,
			student_designator: personRow.student_designator,
			sessions: sessionRows.map((row) => toSession(row)),
		},
		records,
		results,
	};
};

export const getPersonsPage = async (page = 1): Promise<Paginated<User>> => {
	const { db } = getDatabase();
	const [countRow] = await db.select({ count: sqlCount() }).from(person);
	const total = countRow?.count ?? 0;
	const pagination = getPagination(total, page);
	const rows = await db
		.select({ id: person.id, name: person.name, student_designator: person.student_designator })
		.from(person)
		.orderBy(asc(person.name), asc(person.id))
		.limit(PAGE_SIZE)
		.offset(pagination.offset);
	return {
		count: total,
		next: pagination.next,
		previous: pagination.previous,
		results: rows.map((row) => toUser(row)),
	};
};

export const searchPersons = async (nameQuery: string): Promise<User[]> => {
	const trimmed = nameQuery.trim();
	if (!trimmed) {
		return [];
	}
	const { db } = getDatabase();
	const rows = await db
		.select({ id: person.id, name: person.name, student_designator: person.student_designator })
		.from(person)
		.where(sql`POSITION(LOWER(${trimmed}) IN LOWER(${person.name})) > 0`)
		.orderBy(asc(person.name), asc(person.id))
		.limit(PAGE_SIZE);
	return rows.map((row) => toUser(row));
};
