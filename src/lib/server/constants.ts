export const PAGE_SIZE = 20;

export const RESULT_EVENTS = [
	"333",
	"222",
	"444",
	"555",
	"666",
	"777",
	"333bf",
	"333fm",
	"333oh",
	"minx",
	"pyram",
	"clock",
	"skewb",
	"sq1",
	"444bf",
	"555bf",
	"fto",
] as const;

export const RESULT_EVENT_SET = new Set<string>(RESULT_EVENTS);

export const STUDENT_DESIGNATORS = ["UTSG", "UTM", "UTSC", "Non-UofT"] as const;
export const STUDENT_DESIGNATOR_SET = new Set<string>(STUDENT_DESIGNATORS);

export const SCRAMBLE_NUMS = [-2, -1, 1, 2, 3, 4, 5] as const;
