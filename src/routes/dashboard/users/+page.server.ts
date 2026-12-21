import { getPersonsPage } from "#lib/server/queries.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({ initialUsers: await getPersonsPage(1) });
