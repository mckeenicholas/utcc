import { error } from "@sveltejs/kit";
import { getPersonProfile } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const personId = Number(params.id);
	const profile = Number.isSafeInteger(personId) ? await getPersonProfile(personId) : null;
	if (!profile) {
		error(404, "Competitor not found");
	}
	return { profile, personId };
};
