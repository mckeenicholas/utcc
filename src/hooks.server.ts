import { redirect } from "@sveltejs/kit";
import { getUserForToken, SESSION_COOKIE } from "#lib/server/session.js";
import type { Handle } from "@sveltejs/kit/hooks";

const PUBLIC_ROUTE_GROUP = "(public)";

const isPublicRoute = (routeId: string | null) => routeId?.split("/").includes(PUBLIC_ROUTE_GROUP) ?? false;

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = token ? await getUserForToken(token) : null;

	if (!event.isRemoteRequest && event.route.id !== null && !isPublicRoute(event.route.id) && !event.locals.user) {
		redirect(303, "/dashboard/signin");
	}

	return resolve(event);
};
