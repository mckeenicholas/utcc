import { command, query } from "$app/server";
import { requireUser } from "./guards.js";

export const protectedCommand = <Input, Output>(handler: (input: Input) => Output | Promise<Output>) =>
	command("unchecked", (input: Input) => {
		requireUser();
		return handler(input);
	});

export const protectedQuery = <Input, Output>(handler: (input: Input) => Output | Promise<Output>) =>
	query("unchecked", (input: Input) => {
		requireUser();
		return handler(input);
	});

// Explicit opt-outs for genuinely public remote functions.
export { command as publicCommand, query as publicQuery } from "$app/server";
