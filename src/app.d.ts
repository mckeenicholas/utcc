// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		// Interface Error {}
		interface Locals {
			user: { id: number; username: string } | null;
		}
		// Interface PageData {}
		// Interface PageState {}
		// Interface Platform {}
	}
}

// oxlint-disable-next-line unicorn/require-module-specifiers
export {};
