import { getPersonsPage, searchPersons } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get("q")?.trim() ?? "";
	const page = Number(url.searchParams.get("page") ?? "1");
	if (query) {
		const users = await searchPersons(query);
		return {
			mode: "search" as const,
			query,
			initialUsers: users,
			initialPage: 1,
			initialCount: users.length,
		};
	}
	const initial = await getPersonsPage(Number.isFinite(page) ? page : 1);
	return {
		mode: "page" as const,
		query: "",
		initialUsers: initial.results,
		initialPage: Math.max(1, Math.trunc(page) || 1),
		initialCount: initial.count,
	};
};
