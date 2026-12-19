<script lang="ts">
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import authFetch from "#lib/authFetch.js";
import ScrambleViewer from "#lib/components/ScrambleViewer.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import { type ScrambleResponse, eventNames } from "#lib/types.js";
import { BASE_URL } from "#lib/utils.js";

let scrambles: string[] = $state([]);
let extraScrambles: string[] = $state([]);
let compData: ScrambleResponse | null = $state(null);
let loading = $state(true);
let loadError = $state("");

const { compid, set } = page.params;

const fetchScrambles = async () => {
	loadError = "";

	try {
		const scrambleResponse = await authFetch(`${BASE_URL}/api/scrambles/${compid}/${set}/`);

		if (scrambleResponse.status === 403) {
			goto("/dashboard/signin");
			return;
		}

		if (!scrambleResponse.ok) {
			throw new Error(scrambleResponse.statusText);
		}

		const competitionData: ScrambleResponse = await scrambleResponse.json();

		scrambles = competitionData.scrambles
			.filter((scramble) => scramble.scramble_num > 0)
			.toSorted((a, b) => a.scramble_num - b.scramble_num)
			.map((scramble) => scramble.scramble);

		extraScrambles = competitionData.scrambles
			.filter((scramble) => scramble.scramble_num < 0)
			.toSorted((a, b) => a.scramble_num - b.scramble_num)
			.map((scramble) => scramble.scramble);

		compData = competitionData;
	} catch (error) {
		console.error("Failed to load scramble set:", error);
		loadError = "Failed to load this scramble set.";
	} finally {
		loading = false;
	}
};

onMount(fetchScrambles);
</script>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-4xl px-4 sm:px-6">
		{#if loading}
			<div aria-hidden="true">
				<div class="mb-6 flex flex-col gap-2">
					<Skeleton class="h-3 w-36" />
					<Skeleton class="h-8 w-2/3 max-w-xl" />
				</div>
				<div class="border border-border bg-surface p-6">
					<Skeleton class="mx-auto h-64 w-full max-w-3xl" />
					<div class="mt-6 flex flex-wrap justify-center gap-2">
						{#each Array.from({ length: 5 }) as _, index (index)}
							<Skeleton class="h-9 w-24" />
						{/each}
					</div>
				</div>
			</div>
		{:else if loadError}
			<div class="border border-red-200 bg-surface p-8 text-center dark:border-red-900/60">
				<p class="text-xs font-medium text-uoft-warm-red dark:text-red-400">{loadError}</p>
				<button
					type="button"
					onclick={fetchScrambles}
					class="mt-4 rounded-sm bg-uoft-blue px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80"
				>
					Try Again
				</button>
			</div>
		{:else if compData}
			<div class="mb-6 flex flex-col gap-2">
				<a
					href="/dashboard/competitions/{compid}/scrambles"
					class="text-xs font-semibold text-brand transition-colors hover:text-uoft-blue-80"
				>
					&larr; Back to Scramble Sets
				</a>
				<h1 class="text-2xl font-bold tracking-tight text-main sm:text-3xl">
					{compData.competition}: {eventNames[compData.event]} Round {compData.round}
					<span class="text-secondary"> &middot; Scramble Set {compData.scramble_set}</span>
				</h1>
			</div>

			<div class="flex items-center justify-center">
				<ScrambleViewer event={compData.event} {scrambles} extras={extraScrambles} />
			</div>
		{/if}
	</div>
</div>
