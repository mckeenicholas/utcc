import { redirect } from "@sveltejs/kit";
import { destroySession } from "#lib/server/session.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = () => {
	redirect(303, "/dashboard/signin");
};

export const actions: Actions = {
	default: async ({ cookies }) => {
		await destroySession(cookies);
		redirect(303, "/dashboard/signin");
	},
};
