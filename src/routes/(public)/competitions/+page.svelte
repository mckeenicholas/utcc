<script lang="ts">
import { untrack } from "svelte";
import CompetitionCard from "#lib/components/CompetitionCard.svelte";
import PaginationControls from "#lib/components/PaginationControls.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import SessionSelector from "#lib/components/SessionSelector.svelte";
import SkeletonCompetitionList from "#lib/components/SkeletonCompetitionList.svelte";
import UofTSelector from "#lib/components/UofTSelector.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import { listCompetitions } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import type { Competition, Session, StudentStatus } from "#lib/types.js";
import { getTotalPages, PAGINATION_SIZE } from "#lib/utils.js";

let { data } = $props();
const initial = untrack(() => data.initialCompetitions);

let competitions: Competition[] = $state(initial.results);
const loading = createDelayedLoading();
let errorMessage = $state<string | null>(null);
let currentPage = $state(untrack(() => data.filters.page));
let totalPages = $state(getTotalPages(initial.count));
let hasNext = $state(Boolean(initial.next));
let hasPrevious = $state(Boolean(initial.previous));
let totalCount = $state(initial.count);
const allSessions: Session[] = $derived(data.sessions);
let selectedSession: string[] = $state(untrack(() => [...data.filters.sessionIds]));
let selectedDesignator: StudentStatus = $state(untrack(() => [...data.filters.studentDesignators]));
let selectedOrdering: string = $state(untrack(() => data.filters.ordering));

const sortOptions = [
	{ label: "Date: Newest First", value: "-date" },
	{ label: "Date: Oldest First", value: "date" },
	{ label: "Name: A to Z", value: "name" },
	{ label: "Name: Z to A", value: "-name" },
	{ label: "Designator: A to Z", value: "student_designator" },
	{ label: "Designator: Z to A", value: "-student_designator" },
];

const fetchCompetitions = async (page = 1) => {
	loading.start();
	errorMessage = null;

	try {
		const response = await loadQuery(
			listCompetitions({
				page,
				sessionIds: [...selectedSession],
				studentDesignators: [...selectedDesignator],
				ordering: selectedOrdering,
			}),
		);

		competitions = response.results;
		currentPage = page;
		totalCount = response.count;
		hasNext = Boolean(response.next);
		hasPrevious = Boolean(response.previous);
		totalPages = getTotalPages(totalCount);
	} catch (error) {
		console.error("Error fetching competitions:", error);
		errorMessage = "Failed to load competitions. Please try again later.";
	} finally {
		loading.stop();
	}
};

let filtersInitialised = false;
$effect(() => {
	void selectedSession;
	void selectedDesignator;
	void selectedOrdering;
	if (!filtersInitialised) {
		filtersInitialised = true;
		return;
	}
	currentPage = 1;
	void fetchCompetitions(1);
});

const goToNextPage = () => {
	if (hasNext) {
		void fetchCompetitions(currentPage + 1);
	}
};

const goToPreviousPage = () => {
	if (hasPrevious) {
		void fetchCompetitions(currentPage - 1);
	}
};

const goToPage = (page: number) => {
	if (page >= 1 && page <= totalPages) {
		void fetchCompetitions(page);
	}
};
</script>

<svelte:head>
	<title>Competitions | University of Toronto Cube Club</title>
	<meta name="description" content="University of Toronto Rubik's Cube Club competitions archive." />
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<div class="mb-6">
			<h1 class="text-2xl font-bold tracking-tight text-main sm:text-3xl">Competitions</h1>
			<p class="mt-1 text-sm text-secondary">Browse official club tournaments and sessions.</p>
		</div>

		<!-- Filter Bar -->
		<div class="mb-6 flex flex-wrap items-center gap-4 border border-border bg-surface p-4 sm:p-5">
			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Session:</span>
				<SessionSelector bind:value={selectedSession} sessionData={allSessions} />
			</div>
			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Status:</span>
				<UofTSelector bind:status={selectedDesignator} />
			</div>
			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Order:</span>
				<div class="w-44">
					<SelectMenu bind:value={selectedOrdering} options={sortOptions} />
				</div>
			</div>
		</div>

		{#if loading.visible}
			<SkeletonCompetitionList count={5} />
		{:else if errorMessage}
			<div class="border border-red-200 bg-surface p-8 text-center sm:p-12 dark:border-red-900/60">
				<div
					class="mx-auto flex h-10 w-10 items-center justify-center rounded bg-red-50 text-uoft-warm-red dark:bg-red-950/40 dark:text-red-400"
				>
					<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
						/>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">Error Loading Competitions</h3>
				<p class="mt-1 text-sm text-secondary">{errorMessage}</p>
				<button
					onclick={() => globalThis.location.reload()}
					class="mt-4 inline-flex items-center rounded-sm bg-uoft-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-uoft-blue-80 focus:outline-none dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
				>
					Try Again
				</button>
			</div>
		{:else if competitions.length > 0}
			<!-- Competitions List -->
			<div class="space-y-3">
				{#each competitions as competition (competition.id)}
					<CompetitionCard {competition} />
				{/each}
			</div>

			{#if totalPages > 1}
				<div class="mt-4 border border-border bg-surface p-4">
					<PaginationControls
						{currentPage}
						{totalPages}
						{totalCount}
						itemsPerPage={PAGINATION_SIZE}
						{hasNext}
						{hasPrevious}
						onPageChange={goToPage}
						onNext={goToNextPage}
						onPrevious={goToPreviousPage}
					/>
				</div>
			{/if}
		{:else}
			<!-- Empty State -->
			<div class="border border-border bg-surface p-12 text-center">
				<div class="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-surface-muted text-secondary">
					<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
						/>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">No Competitions Found</h3>
				<p class="mt-1 text-xs text-secondary">There are no competitions matching the selected filters.</p>
			</div>
		{/if}
	</div>
</div>
