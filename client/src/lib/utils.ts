import { dev } from "$app/env";
import { formatCentiseconds } from "@wca/helpers";
import {
	type PersonResult,
	type PersonalRecords,
	type ProfileEventResult,
	type ProfileRecordDetail,
	type ProfileRoundResult,
	type WCAEvent,
	eventListIdx,
	eventSolves,
	isWCAEvent,
} from "./types";

export const BASE_URL = dev ? "http://localhost:8000" : "https://utcc.nmckee.org";

// Updated URLs to match backend structure
export const latestCompetitionsURL = `${BASE_URL}/api/competitions/`;
export const latestResultsURL = `${BASE_URL}/api/competitions/latest/results/`;
export const recordsURL = `${BASE_URL}/api/records/`;

export const PAGINATION_SIZE = 20;

export const toInt = (str: string): number | null => {
	if (str.trim() === "") {
		return null;
	}
	const num = Number(str);
	if (Number.isNaN(num) || !Number.isFinite(num)) {
		return null;
	}
	return Number(num.toFixed(0));
};

const compareTime = (time1: number, time2: number) => {
	if (time1 > 0 && time2 > 0) {
		return time1 - time2;
	}
	if (time1 < 0 && time2 > 0) {
		return 1;
	}
	if (time1 > 0 && time2 < 0) {
		return -1;
	}
	if (time1 === 0 && time2 !== 0) {
		return 1;
	}
	if (time1 !== 0 && time2 === 0) {
		return -1;
	}

	return 0;
};

export const SINGLE_PRIMARY_EVENTS: readonly WCAEvent[] = ["333bf", "444bf", "555bf", "333mbf"] as const;

export const isSinglePrimaryEvent = (event: WCAEvent): boolean => SINGLE_PRIMARY_EVENTS.includes(event);

export const compareResults = (person1: PersonResult, person2: PersonResult, event?: WCAEvent): number => {
	if (event && isSinglePrimaryEvent(event)) {
		const singleComparison = compareTime(person1.single, person2.single);
		if (singleComparison !== 0) {
			return singleComparison;
		}

		return compareTime(person1.average, person2.average);
	}

	const averageComparison = compareTime(person1.average, person2.average);
	if (averageComparison !== 0) {
		return averageComparison;
	}

	return compareTime(person1.single, person2.single);
};

export const renderTime = (time: number | null): string => {
	if (!time) {
		return "";
	}

	return formatCentiseconds(time);
};

// Formats data in correct order for person records table.
export const processPersonalRecords = (records: PersonalRecords) => {
	const recordEntries = Object.entries(records).filter((entry): entry is [WCAEvent, ProfileRecordDetail] =>
		isWCAEvent(entry[0]),
	);
	recordEntries.sort((a, b) => {
		const [eventA] = a;
		const [eventB] = b;
		return eventListIdx[eventA] - eventListIdx[eventB];
	});
	return recordEntries;
};

// Calculates PRs to highlight and formats data for the results table
export const generateRecordsForEvent = (results: ProfileEventResult) => {
	const processedResults = results.competitions
		.map((comp) => ({
			...comp,
			rounds: comp.rounds.map((round) => ({
				...round,
				averageRecord: false,
				singleRecord: false,
			})),
		}))
		.toSorted((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

	let singleRecordTime = Infinity;
	let averageRecordTime = Infinity;

	for (const competition of processedResults) {
		const bestSingleRound = competition.rounds.reduce<ProfileRoundResult | null>((best, current) => {
			if (current.single > 0 && current.single < (best?.single ?? Infinity)) {
				return current;
			}
			return best;
		}, null);

		const bestAverageRound = competition.rounds.reduce<ProfileRoundResult | null>((best, current) => {
			if (current.average > 0 && current.average < (best?.average ?? Infinity)) {
				return current;
			}
			return best;
		}, null);

		if (bestSingleRound && bestSingleRound.single < singleRecordTime) {
			singleRecordTime = bestSingleRound.single;
			bestSingleRound.singleRecord = true;
		}

		if (bestAverageRound && bestAverageRound.average < averageRecordTime) {
			averageRecordTime = bestAverageRound.average;
			bestAverageRound.averageRecord = true;
		}
	}

	return { event: results.event, results: processedResults.toReversed() };
};

export const getMeanType = (event: WCAEvent) => {
	if (eventSolves[event] === 3) {
		return "Mean";
	}

	return "Average";
};

export const checkLoginStatus = async () => {
	try {
		const loggedInData = await fetchJson<{ logged_in: boolean }>(`${BASE_URL}/api/users/auth/status/`, {
			credentials: "include",
		});
		return loggedInData.logged_in;
	} catch {
		return false;
	}
};

export const formatCompetitionDate = (dateStr: string) => {
	const utcDate = new Date(`${dateStr}T12:00:00Z`);
	return utcDate.toLocaleDateString();
};

export const fetchJson = async <T>(url: string | URL, options?: RequestInit): Promise<T> => {
	const response = await fetch(url, options);

	if (!response.ok) {
		throw new Error(`Failed to fetch: ${response.statusText}`);
	}

	const data: T = await response.json();
	return data;
};

export const sortEvents = (a: WCAEvent, b: WCAEvent) => eventListIdx[a] - eventListIdx[b];

export const scrambleOrder = {
	"-1": { idx: 6, name: "E1" },
	"-2": { idx: 7, name: "E2" },
	"1": { idx: 1, name: "1" },
	"2": { idx: 2, name: "2" },
	"3": { idx: 3, name: "3" },
	"4": { idx: 4, name: "4" },
	"5": { idx: 5, name: "5" },
} as const;

export const formatScramble = (scrambleStr: string, event: WCAEvent) => {
	const cubeMovesPerLine = 12;
	const sq1ClockMovesPerLine = 5;
	const cubeMaxMoveLength = 4; // Maximum length of a move (e.g., "3Rw'")
	const sq1ClockMaxMoveLength = 8;

	if (event === "minx") {
		const lines = scrambleStr.split("\n").map((line) => `${line} `);
		return { lines, numLines: lines.length };
	}

	const splitChar = event === "sq1" ? " / " : " ";
	const moves = scrambleStr.split(splitChar);
	const lines = [];

	const movesPerLine = event === "sq1" || event === "clock" ? sq1ClockMovesPerLine : cubeMovesPerLine;
	const maxMoveLength = event === "sq1" || event === "clock" ? sq1ClockMaxMoveLength : cubeMaxMoveLength;

	for (let i = 0; i < moves.length; i += movesPerLine) {
		const lineMoves = moves.slice(i, i + movesPerLine);
		const paddedMoves = lineMoves.map((move) => {
			if (event === "sq1") {
				// Split the tuple (e.g., "(1, -5)") into its numbers
				const [top, bottom] = move
					.slice(1, -1)
					.split(",")
					.map((s) => s.trim());

				// Add a space before positive numbers for alignment
				const paddedTop = top.startsWith("-") ? top : ` ${top}`;
				const paddedBottom = bottom.startsWith("-") ? bottom : ` ${bottom}`;

				return `(${paddedTop},${paddedBottom})`;
			}
			return move.padEnd(maxMoveLength);
		});
		lines.push(paddedMoves.join(splitChar));
	}

	return { lines, numLines: lines.length };
};

export const getDroppedIndices = (times: number[]): Set<number> => {
	if (times.length !== 5) {
		return new Set();
	}
	const nonZero = times.filter((t) => t !== 0);
	if (nonZero.length < 5) {
		return new Set();
	}

	const mapped = times.map((t, idx) => ({
		idx,
		val: t > 0 ? t : Infinity,
	}));

	let worstIdx = 0;
	let maxVal = mapped[0].val;
	for (let i = 1; i < mapped.length; i++) {
		if (mapped[i].val > maxVal) {
			maxVal = mapped[i].val;
			worstIdx = i;
		}
	}

	let bestIdx = -1;
	let minVal = Infinity;
	for (let i = 0; i < mapped.length; i++) {
		if (i !== worstIdx && mapped[i].val < minVal) {
			minVal = mapped[i].val;
			bestIdx = i;
		}
	}

	const result = new Set<number>();
	if (worstIdx !== -1) {
		result.add(worstIdx);
	}
	if (bestIdx !== -1) {
		result.add(bestIdx);
	}
	return result;
};
