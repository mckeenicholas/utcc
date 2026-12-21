import { randomScrambleForEvent } from "cubing/scramble";
import { setSearchDebug } from "cubing/search";
import { remapScramble } from "./remap";

setSearchDebug({
	logPerf: false,
	showWorkerInstantiationWarnings: false,
	scramblePrefetchLevel: "none",
});

const CUBING_EVENTS = new Set([
	"222",
	"333",
	"444",
	"555",
	"666",
	"777",
	"333fm",
	"333oh",
	"333bf",
	"444bf",
	"555bf",
	"333mbf",
	"clock",
	"skewb",
	"sq1",
	"pyram",
	"minx",
]);

export const generateScrambles = (event: string, count: number): Promise<string[]> => {
	const eventKey = event.toLowerCase();
	if (!CUBING_EVENTS.has(eventKey)) {
		throw new Error(`Unsupported puzzle type: ${event}`);
	}

	const requestedCount = Math.min(count, 100);
	return Promise.all(
		Array.from({ length: requestedCount }, () =>
			randomScrambleForEvent(eventKey).then((alg) => remapScramble(alg, eventKey).toString()),
		),
	);
};
