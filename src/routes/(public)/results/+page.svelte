<script lang="ts">
import { untrack } from "svelte";
import CompetitionResultsDisplay from "#lib/components/CompetitionResultsDisplay.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonTable from "#lib/components/SkeletonTable.svelte";
import UofTSelector from "#lib/components/UofTSelector.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import { competitionResults } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import { filterResultsByStudentStatus } from "#lib/results.js";
import {
	type Competition,
	type CompetitionResults,
	eventNames,
	type StudentStatus,
	type WCAEvent,
} from "#lib/types.js";
import { formatCompetitionDate, sortEvents } from "#lib/utils.js";

let { data } = $props();
let results: CompetitionResults | null = $state(untrack(() => data.results));
const competitionList: Competition[] | null = $derived(data.competitionList);
let selectedCompetitionId = $state<number | null>(untrack(() => data.results?.competition.id ?? null));
let selectedCompValue = $state<string>(untrack(() => data.results?.competition.id?.toString() ?? ""));
let studentStatus = $state<StudentStatus>([]);
const loading = createDelayedLoading();
let hasError = $state(false);

const competitionOptions = $derived(
	competitionList?.map((comp) => ({
		label: `${comp.name} (${formatCompetitionDate(comp.date)})`,
		value: comp.id.toString(),
	})) ?? [],
);

$effect(() => {
	if (selectedCompetitionId !== null) {
		selectedCompValue = selectedCompetitionId.toString();
	}
});

$effect(() => {
	if (selectedCompValue && Number(selectedCompValue) !== selectedCompetitionId) {
		switchCompetition(Number(selectedCompValue));
	}
});

const fetchLatest = async () => {
	loading.start();
	hasError = false;
	try {
		const competitionData = await loadQuery(
			competitionResults({
				competitionId: selectedCompetitionId,
				sessionIds: [],
			}),
		);
		results = competitionData;
		if (competitionData?.competition) {
			selectedCompetitionId = competitionData.competition.id;
		}
	} catch (error) {
		console.error("Error loading results:", error);
		hasError = true;
	} finally {
		loading.stop();
	}
};

const switchCompetition = async (compId: number) => {
	if (selectedCompetitionId === compId) {
		return;
	}
	selectedCompetitionId = compId;
	loading.start();
	hasError = false;
	try {
		results = await loadQuery(competitionResults({ competitionId: compId, sessionIds: [] }));
	} catch (error) {
		console.error("Failed to fetch competition results:", error);
		hasError = true;
	} finally {
		loading.stop();
	}
};

const filteredResults: CompetitionResults | null = $derived(filterResultsByStudentStatus(results, studentStatus));

const availableEvents: WCAEvent[] = $derived.by(() => {
	if (!filteredResults?.results) {
		return [];
	}
	return filteredResults.results.map((r) => r.event).toSorted(sortEvents);
});

const scrollToEvent = (eventId: string) => {
	const element = document.querySelector(`#event-${eventId}`);
	if (element) {
		element.scrollIntoView({ behavior: "smooth", block: "start" });
	}
};
</script>

<svelte:head>
	<title>Results | University of Toronto Cube Club</title>
	<meta
		name="description"
		content="Official competition results, solve times, and round standings for the University of Toronto Rubik's Cube Club."
	/>
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<!-- Header -->
		<div class="mb-6">
			{#if results?.competition && !loading.visible}
				{@const comp = results.competition}
				<div class="flex items-center gap-2">
					{#if comp.session_name}
						<span class="rounded-sm bg-surface-muted px-2 py-0.5 text-xs font-semibold text-brand">
							{comp.session_name}
						</span>
					{/if}
					<span class="text-xs text-secondary">
						{formatCompetitionDate(comp.date)}
					</span>
				</div>
				<h1 class="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">
					{comp.name}
				</h1>
			{:else if loading.visible}
				<div class="flex items-center gap-2">
					<Skeleton class="h-4 w-20" />
					<Skeleton class="h-4 w-24" />
				</div>
				<Skeleton class="mt-2 h-8 w-64 max-w-full" />
			{/if}
		</div>

		<!-- Toolbar: Switcher & Status Filter -->
		<div class="mb-6 flex flex-wrap items-center gap-4 border border-border bg-surface p-4 sm:p-5">
			{#if competitionList && competitionList.length > 0}
				<div class="flex items-center gap-2">
					<span class="text-xs font-medium text-secondary">Competition:</span>
					<div class="w-56 sm:w-64">
						<SelectMenu
							bind:value={selectedCompValue}
							options={competitionOptions}
							placeholder="Select competition..."
						/>
					</div>
				</div>
			{/if}

			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Status:</span>
				<UofTSelector bind:status={studentStatus} />
			</div>
		</div>

		<!-- Sticky Event Navigation Strip -->
		{#if !loading.visible && availableEvents.length > 0}
			<div
				class="sticky top-0 z-20 -mx-4 mb-6 overflow-x-auto border-y border-border bg-surface px-4 py-2.5 sm:mx-0 sm:border"
			>
				<div class="flex items-center gap-1.5">
					<span class="mr-2 shrink-0 text-xs font-bold tracking-wider text-brand uppercase"> Jump to: </span>
					{#each availableEvents as event (event)}
						<button
							type="button"
							class="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-surface-muted px-2.5 py-1 text-xs font-medium text-secondary transition-colors hover:bg-uoft-blue hover:text-white"
							onclick={() => scrollToEvent(event)}
						>
							<span class="cubing-icon event-{event} text-sm"></span>
							<span class="whitespace-nowrap">{eventNames[event]}</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Main Results Section -->
		{#if loading.visible}
			<div class="space-y-6" aria-hidden="true">
				{#each Array.from({ length: 2 }) as _, index (index)}
					<div class="overflow-hidden border border-border bg-surface">
						<div class="flex items-center gap-2.5 border-b border-border bg-uoft-blue px-4 py-2.5 sm:px-5">
							<Skeleton class="h-7 w-7 bg-white/20" />
							<Skeleton class="h-4 w-36 max-w-full bg-white/20" />
							<Skeleton class="ml-2 h-4 w-16 bg-white/20" />
						</div>
						<SkeletonTable rows={5} columns={6} bordered={false} />
					</div>
				{/each}
			</div>
		{:else if hasError}
			<div class="border border-red-200 bg-surface p-8 text-center sm:p-12 dark:border-red-900/60">
				<div
					class="mx-auto flex h-10 w-10 items-center justify-center rounded bg-red-50 text-uoft-warm-red dark:bg-red-950/40 dark:text-red-400"
				>
					<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
						/>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">Failed to Load Results</h3>
				<p class="mt-1 text-sm text-secondary">Could not retrieve competition results from the server.</p>
				<button
					type="button"
					class="mt-4 inline-flex items-center rounded-sm bg-uoft-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-uoft-blue-80 focus:outline-none dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
					onclick={fetchLatest}
				>
					Retry
				</button>
			</div>
		{:else if filteredResults}
			<CompetitionResultsDisplay competitionResults={filteredResults} />
		{/if}
	</div>
</div>
