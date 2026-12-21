<script lang="ts">
import { untrack } from "svelte";
import ScrambleCard from "#lib/components/ScrambleCard.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import {
	deleteScrambleSetAction,
	generateScramblesAction,
	setScrambleVisibilityAction,
} from "#lib/remote/admin.remote.js";
import { adminCompetitionScrambles } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import { type CompetitionScrambleSets, eventNames, type WCAEvent } from "#lib/types.js";
import { eventSelectOptions, getAttemptCount } from "#lib/utils.js";

const eventOptions = eventSelectOptions;

let { data } = $props();
const compId = $derived(String(data.competitionId));

let competitionScrambles: CompetitionScrambleSets | null = $state(untrack(() => data.initialScrambles));
let selectedEvent: WCAEvent = $state("333");
let selectedRound = $state(1);
let selectedCount = $state(1);
let generating = $state(false);
let loadError = $state("");

const fetchScrambles = async () => {
	loadError = "";

	try {
		competitionScrambles = await loadQuery(adminCompetitionScrambles(data.competitionId));
	} catch (error) {
		console.error("Failed to load scrambles:", error);
		loadError = "Failed to load scramble sets.";
	}
};

const generateScrambleSet = async () => {
	if (selectedEvent === "333mbf" || selectedEvent === "fto") {
		console.error("Scrambles are not implemented for this event");
		return;
	}

	generating = true;

	try {
		const numScrambles = getAttemptCount(selectedEvent) + 2;
		await generateScramblesAction({
			competitionId: data.competitionId,
			event: selectedEvent,
			round: selectedRound,
			count: numScrambles,
			numSets: selectedCount,
		});
		await fetchScrambles();
	} catch (error) {
		console.error("Failed to generate scrambles:", error);
		loadError = "Failed to generate scramble sets.";
	} finally {
		generating = false;
	}
};

const deleteScramble = async (setId: number) => {
	try {
		await deleteScrambleSetAction({ competitionId: data.competitionId, setId });
	} catch (error) {
		console.error("Failed to delete scramble set:", error);
	}
	await fetchScrambles();
};

const updateVisibility = async (setId: number, visibility: boolean) => {
	try {
		await setScrambleVisibilityAction({
			competitionId: data.competitionId,
			setId,
			visibility,
		});
	} catch (error) {
		console.error("Failed to update scramble visibility:", error);
	}
	await fetchScrambles();
};
</script>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-4xl px-4 sm:px-6">
		<div class="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<a
					href="/dashboard/competitions"
					class="text-xs font-semibold text-brand transition-colors hover:text-uoft-blue-80"
				>
					&larr; Back to Competitions
				</a>
				<h1 class="mt-2 text-2xl font-bold tracking-tight text-main sm:text-3xl">Manage Scrambles</h1>
			</div>
		</div>

		{#if generating}
			<div
				class="mb-6 rounded-sm border border-uoft-blue/20 bg-uoft-blue/5 p-4 dark:border-blue-500/30 dark:bg-blue-950/40"
			>
				<div class="flex items-center">
					<div
						class="me-4 h-5 w-5 animate-spin rounded-full border-2 border-border border-t-uoft-blue dark:border-t-blue-400"
					></div>
					<p class="text-xs font-semibold text-brand">Generating scrambles...</p>
				</div>
			</div>
		{/if}

		<!-- Generate Scrambles Section -->
		<div class="mb-6 border border-border bg-surface p-6">
			<h2 class="mb-4 text-base font-bold text-main">Generate New Scramble Set</h2>
			<div class="space-y-4">
				<div>
					<label for="event" class="block text-xs font-semibold tracking-wider text-secondary uppercase">Event</label>
					<div class="mt-1">
						<SelectMenu bind:value={selectedEvent} options={eventOptions} />
					</div>
				</div>

				<div class="flex gap-3">
					<div class="w-full">
						<label for="round" class="block text-xs font-semibold tracking-wider text-secondary uppercase">Round</label>
						<input
							bind:value={selectedRound}
							id="round"
							type="number"
							min="1"
							class="mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-main focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
						/>
					</div>
					<div class="w-full">
						<label for="count" class="block text-xs font-semibold tracking-wider text-secondary uppercase">Count</label>
						<input
							bind:value={selectedCount}
							id="count"
							type="number"
							min="1"
							class="mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-main focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
						/>
					</div>
				</div>

				<button
					onclick={generateScrambleSet}
					disabled={!selectedEvent || generating}
					class="w-full rounded-sm bg-uoft-blue px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80 disabled:opacity-50 dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
				>
					{generating ? "Generating..." : "Generate Scramble Set"}
				</button>
			</div>
		</div>

		<!-- Existing Scrambles Section -->
		{#if loadError}
			<div class="mt-4 mb-8 border border-red-200 bg-surface p-8 text-center dark:border-red-900/60">
				<p class="text-xs font-medium text-uoft-warm-red dark:text-red-400">{loadError}</p>
				<button
					type="button"
					onclick={fetchScrambles}
					class="mt-4 rounded-sm bg-uoft-blue px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80"
				>
					Try Again
				</button>
			</div>
		{:else}
			<div class="mt-4 mb-8">
				<div class="mb-4">
					<h2 class="text-lg font-bold text-main">Available Scramble Sets</h2>
				</div>

				{#if competitionScrambles && competitionScrambles.length > 0}
					{#each competitionScrambles as eventData (eventData.event)}
						<div class="mb-4 divide-y divide-border border border-border bg-surface">
							{#each eventData.rounds as roundData (roundData.round)}
								<div class="flex items-center space-x-4 bg-surface-subtle p-2.5 ps-4">
									<div class="min-w-0 text-xs font-bold text-main">
										{eventNames[eventData.event]}
									</div>
									<div class="text-xs text-secondary">
										Round {roundData.round}
									</div>
								</div>
								{#each roundData.sets as scrambleSet (scrambleSet.id)}
									<div class="px-4">
										<ScrambleCard
											{compId}
											scrambleSetId={scrambleSet.id}
											setNum={scrambleSet.scramble_set}
											visibility={scrambleSet.visible}
											onDelete={() => deleteScramble(scrambleSet.id)}
											onSetVisibility={(status) => updateVisibility(scrambleSet.id, status)}
										/>
									</div>
								{/each}
							{/each}
						</div>
					{/each}
				{:else}
					<div class="border border-border bg-surface p-8 text-center">
						<p class="text-xs text-secondary">No scramble sets found for this competition.</p>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>
