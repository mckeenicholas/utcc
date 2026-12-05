<script lang="ts">
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import authFetch from "#lib/authFetch.js";
import ScrambleCard from "#lib/components/ScrambleCard.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import { eventNames, eventListIdx, eventSolves, type CompetitionScrambleSets, type WCAEvent } from "#lib/types.js";
import { BASE_URL } from "#lib/utils.js";

const eventOptions = Object.entries(eventNames)
	.map(([key, name]) => ({
		label: name,
		value: key,
	}))
	.toSorted((a, b) => eventListIdx[a.value as WCAEvent] - eventListIdx[b.value as WCAEvent]);

const compId = page.params.compid;

let competitionScrambles: CompetitionScrambleSets | null = $state(null);
let selectedEvent: WCAEvent = $state("333");
let selectedRound = $state(1);
let selectedCount = $state(1);
let loading = $state(true);
let generating = $state(false);
let loadError = $state("");

const fetchScrambles = async () => {
	loadError = "";

	try {
		const response = await authFetch(`${BASE_URL}/api/competitions/${compId}/scrambles/`);

		if (response.status === 403) {
			goto("/dashboard/signin");
			return;
		}

		if (!response.ok) {
			throw new Error(response.statusText);
		}

		competitionScrambles = await response.json();
	} catch (error) {
		console.error("Failed to load scrambles:", error);
		loadError = "Failed to load scramble sets.";
	} finally {
		loading = false;
	}
};

onMount(fetchScrambles);

const generateScrambleSet = async () => {
	if (selectedEvent === "333mbf" || selectedEvent === "fto") {
		console.error("Scrambles are not implemented for this event");
		return;
	}

	generating = true;

	try {
		const numScrambles = eventSolves[selectedEvent]! + 2;

		const response = await authFetch(
			`${BASE_URL}/api/scrambles/${compId}/${selectedEvent}/${selectedRound}/generate/`,
			{
				body: JSON.stringify({
					count: numScrambles,
					numSets: selectedCount,
				}),
				headers: {
					"Content-Type": "application/json",
				},
				method: "POST",
			},
		);

		if (!response.ok) {
			throw new Error(response.statusText);
		}

		await fetchScrambles();
	} catch (error) {
		console.error("Failed to generate scrambles:", error);
		loadError = "Failed to generate scramble sets.";
	} finally {
		generating = false;
	}
};

const deleteScramble = async (setId: number) => {
	const response = await authFetch(`${BASE_URL}/api/scrambles/${compId}/${setId}/`, {
		method: "DELETE",
	});

	if (!response.ok) {
		console.error(response.statusText);
	}

	await fetchScrambles();
};

const updateVisibility = async (setId: number, visibility: boolean) => {
	const response = await authFetch(`${BASE_URL}/api/scrambles/${compId}/${setId}/visibility/`, {
		body: JSON.stringify({ visibility }),
		headers: { "Content-Type": "application/json" },
		method: "PATCH",
	});

	if (!response.ok) {
		console.error(response.statusText);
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
		{#if loading}
			<div class="mt-4 mb-8" aria-hidden="true">
				<Skeleton class="mb-4 h-6 w-52 max-w-full" />
				<div class="space-y-4">
					{#each Array.from({ length: 2 }) as _, group (group)}
						<div class="divide-y divide-border border border-border bg-surface">
							<div class="flex items-center gap-4 bg-surface-subtle p-2.5 ps-4">
								<Skeleton class="h-3 w-28 max-w-full" />
								<Skeleton class="h-3 w-12" />
							</div>
							{#each Array.from({ length: 2 }) as _, row (row)}
								<div class="flex items-center justify-between gap-4 p-4">
									<div class="min-w-0 flex-1 space-y-2">
										<Skeleton class="h-4 w-36 max-w-full" />
										<Skeleton class="h-3 w-24" />
									</div>
									<div class="flex shrink-0 gap-2">
										<Skeleton class="h-7 w-16" />
										<Skeleton class="h-7 w-16" />
									</div>
								</div>
							{/each}
						</div>
					{/each}
				</div>
			</div>
		{:else if loadError}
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
											compId={compId!}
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
