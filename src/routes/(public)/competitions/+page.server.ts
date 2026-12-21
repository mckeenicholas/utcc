import { getCompetitions, getSessions } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
	const page = Number(url.searchParams.get("page") ?? "1");
	const sessionIds = url.searchParams.getAll("session_id");
	const studentDesignators = url.searchParams.getAll("student_designator");
	const ordering = url.searchParams.get("ordering") ?? "-date";

	const [initialCompetitions, sessions] = await Promise.all([
		getCompetitions({
			page: Number.isFinite(page) ? page : 1,
			sessionIds,
			studentDesignators,
			ordering,
		}),
		getSessions(),
	]);

	return {
		initialCompetitions,
		sessions,
		filters: { page, sessionIds, studentDesignators, ordering },
	};
};
