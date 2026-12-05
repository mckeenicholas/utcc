<script lang="ts">
import "../app.css";
import { afterNavigate } from "$app/navigation";
import { page } from "$app/state";
import Footer from "#lib/components/Footer.svelte";
import Navbar from "#lib/components/Navbar.svelte";
import { incrementNavigationCount } from "#lib/stores/navigation.js";

const { children } = $props();

afterNavigate(incrementNavigationCount);

const isHomePage = $derived(page.url.pathname === "/");
</script>

<div class="flex min-h-screen flex-col overflow-x-clip bg-canvas text-main antialiased transition-colors duration-150">
	<!--
		Full-width chrome and content. 100vw always includes the classic scrollbar
		width, so this stays the same width whether or not a scrollbar is present.
		The parent clips the overflow under the scrollbar, avoiding horizontal scroll.
	-->
	<div class="flex min-h-screen w-screen flex-col">
		{#if !isHomePage}
			<Navbar />
		{/if}
		<main class="flex-1">
			{@render children()}
		</main>
		<Footer />
	</div>
</div>
