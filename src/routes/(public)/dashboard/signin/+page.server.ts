import { fail, redirect } from "@sveltejs/kit";
import { authenticateUser } from "#lib/server/auth.js";
import { getDatabase } from "#lib/server/db/client.js";
import { createSession } from "#lib/server/session.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) {
		redirect(303, "/dashboard");
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const username = String(formData.get("username") ?? "").trim();
		const password = String(formData.get("password") ?? "");
		if (!username || !password) {
			return fail(400, { error: "Username and password are required", username });
		}

		const { db } = getDatabase();
		const user = await authenticateUser(db, username, password);
		if (!user) {
			return fail(401, { error: "Invalid credentials", username });
		}

		await createSession(user.id, cookies, url.protocol === "https:");
		redirect(303, "/dashboard");
	},
};
