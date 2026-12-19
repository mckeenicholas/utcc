import { randomScrambleForEvent } from "cubing/scramble";
import { setSearchDebug } from "cubing/search";

import { remapScramble } from "./remap";

setSearchDebug({
  logPerf: false,
  showWorkerInstantiationWarnings: false,
  scramblePrefetchLevel: "none",
});

const EVENT_MAP: Record<string, string> = {
  "222": "222",
  "333": "333",
  "444": "444",
  "555": "555",
  "666": "666",
  "777": "777",
  "333fm": "333fm",
  "333oh": "333oh",
  "333bf": "333bf",
  "444bf": "444bf",
  "555bf": "555bf",
  clock: "clock",
  skewb: "skewb",
  sq1: "sq1",
  pyram: "pyram",
  minx: "minx",
  "333mbf": "333mbf",
};

const VALID_PUZZLE_TYPES = Object.keys(EVENT_MAP).toSorted().join(", ");
const MAX_COUNT = 100;

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

async function generateScrambles(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }

  if (body === null || typeof body !== "object") {
    return json({ error: "Request body must be a JSON object." }, 400);
  }

  const { puzzleType, count } = body as {
    puzzleType?: unknown;
    count?: unknown;
  };

  if (typeof puzzleType !== "string") {
    return json({ error: "Field 'puzzleType' must be a string." }, 400);
  }

  const puzzleTypeKey = puzzleType.toLowerCase();
  const cubingEvent = EVENT_MAP[puzzleTypeKey];

  if (!cubingEvent) {
    return json(
      {
        error: `Invalid puzzleType '${puzzleType}'.`,
        validPuzzleTypes: VALID_PUZZLE_TYPES,
      },
      400,
    );
  }

  if (typeof count !== "number" || !Number.isInteger(count) || count <= 0) {
    return json(
      {
        error: "Count must be a positive integer.",
        received: count,
      },
      400,
    );
  }

  const requestedCount = Math.min(count, MAX_COUNT);

  try {
    const scrambles = await Promise.all(
      Array.from({ length: requestedCount }, async () => {
        const alg = await randomScrambleForEvent(cubingEvent);
        return remapScramble(alg, puzzleTypeKey).toString();
      }),
    );
    return json(scrambles);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return json({ error: `Scramble generation failed: ${message}` }, 500);
  }
}

const port = Number(process.env.PORT ?? 8080);

const server = Bun.serve({
  port,
  hostname: "0.0.0.0",
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api/scrambles") {
      if (request.method !== "POST") {
        return json({ error: "Method not allowed." }, 405);
      }
      return generateScrambles(request);
    }

    if (url.pathname === "/health") {
      return json({ status: "ok" });
    }

    return json({ error: "Not found." }, 404);
  },
});

console.log(
  `Scramble service listening on http://${server.hostname}:${server.port}`,
);
