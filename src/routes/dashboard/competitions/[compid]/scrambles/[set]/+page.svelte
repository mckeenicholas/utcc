<script lang="ts">
import ScrambleViewer from "#lib/components/ScrambleViewer.svelte";
import { eventNames, type ScrambleResponse } from "#lib/types.js";

let { data } = $props();
const compid = $derived(String(data.competitionId));
const compData: ScrambleResponse = $derived(data.scrambleSet);

const scrambles = $derived(
	compData.scrambles
		.filter((scramble) => scramble.scramble_num > 0)
		.toSorted((a, b) => a.scramble_num - b.scramble_num)
		.map((scramble) => scramble.scramble),
);

const extraScrambles = $derived(
	compData.scrambles
		.filter((scramble) => scramble.scramble_num < 0)
		.toSorted((a, b) => a.scramble_num - b.scramble_num)
		.map((scramble) => scramble.scramble),
);
</script>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-4xl px-4 sm:px-6">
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
	</div>
</div>
