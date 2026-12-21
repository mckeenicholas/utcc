// Ported from backend/results/models.py. Keep these rules in sync with the stored times.
// Stored single/average columns are checked by verify.ts against these functions.
export const THREE_ATTEMPT_EVENTS = new Set(["666", "777", "444bf", "555bf", "333fm"]);
export const SINGLE_PRIMARY_EVENTS = new Set(["333bf", "444bf", "555bf"]);

export const DNF = -1;
export const DNS = -2;
export const NOT_ATTEMPTED = 0;

export interface Times {
	time1: number;
	time2: number;
	time3: number;
	time4: number;
	time5: number;
}

export const getTimes = (event: string, times: Times): number[] => {
	if (THREE_ATTEMPT_EVENTS.has(event)) {
		return [times.time1, times.time2, times.time3];
	}
	return [times.time1, times.time2, times.time3, times.time4, times.time5];
};

const sortKey = (time: number): number => (time < 0 ? Number.POSITIVE_INFINITY : time);

export const calculateSingleAndAverage = (event: string, times: Times): { single: number; average: number } => {
	const attempts = getTimes(event, times);
	const validTimes = attempts.filter((time) => time > 0);
	const dnfCount = attempts.filter((time) => time < 0).length;

	// Single: fastest valid attempt, otherwise DNF if any was attempted, else not attempted.
	let single = NOT_ATTEMPTED;
	if (validTimes.length === 0) {
		single = dnfCount > 0 ? DNF : NOT_ATTEMPTED;
	} else {
		single = Math.min(...validTimes);
	}

	// Average / mean of 3, matching Django's implementation.
	const notAttemptedCount = attempts.filter((time) => time === 0).length;
	let average = NOT_ATTEMPTED;

	if (attempts.length === 3) {
		if (dnfCount > 0) {
			average = DNF;
		} else if (notAttemptedCount === 0) {
			average = Math.round(attempts.reduce((sum, time) => sum + time, 0) / 3);
		}
	} else if (dnfCount >= 2) {
		average = DNF;
	} else if (notAttemptedCount === 0) {
		const sorted = attempts.toSorted((a, b) => sortKey(a) - sortKey(b));
		const trimmedSum = sorted.slice(1, -1).reduce((sum, time) => sum + time, 0);
		average = Math.round(trimmedSum / 3);
	}

	return { single, average };
};

type TimeKey = readonly [number, number];

const timeKey = (time: number | null): TimeKey => {
	if (time === null || time === 0) {
		return [2, 0];
	}
	if (time < 0) {
		return [1, 0];
	}
	return [0, time];
};

const compareTimeKey = (a: TimeKey, b: TimeKey): number => a[0] - b[0] || a[1] - b[1];

// Mirrors backend/results/views.py `result_rank_key`.
export const compareResultRank = (
	a: { event: string; single: number | null; average: number | null },
	b: { event: string; single: number | null; average: number | null },
): number => {
	if (SINGLE_PRIMARY_EVENTS.has(a.event)) {
		return (
			compareTimeKey(timeKey(a.single), timeKey(b.single)) || compareTimeKey(timeKey(a.average), timeKey(b.average))
		);
	}
	return compareTimeKey(timeKey(a.average), timeKey(b.average)) || compareTimeKey(timeKey(a.single), timeKey(b.single));
};
