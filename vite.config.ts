import adapter from "@sveltejs/adapter-bun";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({
				precompress: true
			}),
			experimental: {
				remoteFunctions: true,
			},
		}),
	],
	ssr: {
		external: ["cubing"],
	},
	worker: { format: "es" },
	build: { minify: "oxc" },
});
