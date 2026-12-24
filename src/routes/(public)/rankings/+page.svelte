<script lang="ts">
import { untrack } from "svelte";
import PaginationControls from "#lib/components/PaginationControls.svelte";
import RankingSelector from "#lib/components/RankingSelector.svelte";
import SkeletonTable from "#lib/components/SkeletonTable.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import { rankings } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import { eventNames, type Paginated, type RecordInstance, type StudentStatus, type WCAEvent } from "#lib/types.js";
import { getAttemptCount, getTotalPages, isSinglePrimaryEvent, PAGINATION_SIZE, renderTime } from "#lib/utils.js";

let { data } = $props();
const initial = untrack(() => data.initialRankings);

let selectedEvent: WCAEvent = $state("333");
let previousEvent: WCAEvent = $state("333");
let isAverage = $state(false);
let showAllResults = $state(false);
let pageNum = $state(1);
let selectedSession: string[] = $state([]);
let uoftStudentStatus: StudentStatus = $state([]);
let results: Paginated<RecordInstance> | null = $state(initial);
const loading = createDelayedLoading();
let currentPage = $state(1);
let totalPages = $state(getTotalPages(initial.count));
let hasNext = $state(Boolean(initial.next));
let hasPrevious = $state(Boolean(initial.previous));
let totalCount = $state(initial.count);

const eventName = $derived(eventNames[selectedEvent]);

const fetchRankings = async () => {
	loading.start();
	try {
		const response = await loadQuery(
			rankings({
				event: selectedEvent,
				type: isAverage ? "average" : "single",
				all: showAllResults,
				page: pageNum,
				sessionIds: [...selectedSession],
				statuses: [...uoftStudentStatus],
			}),
		);

		results = response;
		currentPage = pageNum;
		totalCount = response.count;
		hasNext = Boolean(response.next);
		hasPrevious = Boolean(response.previous);
		totalPages = getTotalPages(totalCount);
	} catch (error) {
		console.error("Failed to fetch rankings:", error);
		results = null;
	} finally {
		loading.stop();
	}
};

const goToPage = (page: number) => {
	if (page >= 1 && page <= totalPages) {
		pageNum = page;
	}
};

const goToNextPage = () => hasNext && (pageNum = currentPage + 1);

const goToPreviousPage = () => hasPrevious && (pageNum = currentPage - 1);

$effect(() => {
	if (selectedEvent !== previousEvent) {
		previousEvent = selectedEvent;
		if (isSinglePrimaryEvent(selectedEvent)) {
			isAverage = false;
		}
	}
});

let filtersInitialised = false;
$effect(() => {
	void isAverage;
	void selectedEvent;
	void selectedSession;
	void showAllResults;
	void uoftStudentStatus;
	if (!filtersInitialised) {
		filtersInitialised = true;
		return;
	}
	pageNum = 1;
});

let fetchInitialised = false;
$effect(() => {
	void isAverage;
	void selectedEvent;
	void selectedSession;
	void showAllResults;
	void uoftStudentStatus;
	void pageNum;
	if (!fetchInitialised) {
		fetchInitialised = true;
		return;
	}
	void fetchRankings();
});
</script>

<svelte:head>
	<title>Rankings | University of Toronto Cube Club</title>
	<meta name="description" content="Rankings for the University of Toronto Rubik's Cube Club." />
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<!-- Header -->
		<div class="mb-6">
			<h1 class="text-2xl font-bold tracking-tight text-main sm:text-3xl">
				Rankings for {eventName}
			</h1>
			<p class="mt-1 text-sm text-secondary">Official club leaderboards by event and student status.</p>
		</div>

		<RankingSelector
			bind:isAverage
			bind:selectedEvent
			bind:showAll={showAllResults}
			bind:session={selectedSession}
			bind:studentStatus={uoftStudentStatus}
			sessionData={data.sessions}
		/>

		<div class="mt-6 overflow-x-auto border border-border bg-surface">
			{#if loading.visible}
				<div class="p-4 sm:p-5">
					<SkeletonTable rows={10} columns={4 + (isAverage ? getAttemptCount(selectedEvent) : 0)} bordered={false} />
				</div>
			{:else if results?.results.length}
				<table class="min-w-full divide-y divide-border">
					<thead class="bg-surface-subtle">
						<tr>
							<th class="w-14 px-4 py-2.5 text-center text-xs font-semibold tracking-wider text-secondary uppercase"
								>#</th
							>
							<th class="px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-secondary uppercase">Name</th>
							<th
								class="px-4 py-2.5 text-right text-xs font-semibold tracking-wider text-secondary uppercase"
								class:lg:pe-24={!isAverage}>Result</th
							>
							<th class="px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-secondary uppercase"
								>Competition</th
							>
							{#if isAverage}
								{#each Array.from({ length: getAttemptCount(selectedEvent) }).keys() as idx (idx)}
									<th
										class="hidden px-4 py-2.5 text-right text-xs font-semibold tracking-wider text-secondary uppercase md:table-cell"
										>Solve {idx + 1}</th
									>
								{/each}
							{/if}
						</tr>
					</thead>
					<tbody class="divide-y divide-border bg-surface">
						{#each results?.results as result, idx (idx)}
							<tr class="transition-colors hover:bg-surface-muted">
								<td
									class="w-14 px-4 py-3 text-center font-mono text-xs font-semibold whitespace-nowrap text-secondary tabular-nums"
								>
									{result.rank}
								</td>
								<td class="px-4 py-3 text-left text-sm font-medium whitespace-nowrap text-main">
									<a href="/persons/{result.person}" class="transition-colors hover:text-brand hover:underline">
										{result.person_name}
									</a>
								</td>
								<td
									class="px-4 py-3 text-right font-mono text-sm font-bold whitespace-nowrap text-brand tabular-nums"
									class:lg:pe-24={!isAverage}
								>
									{renderTime(result.result)}
								</td>
								<td class="px-4 py-3 text-left text-sm whitespace-nowrap text-secondary">
									<a
										class="transition-colors hover:text-brand hover:underline"
										href="/competitions/{result.competition_id}"
									>
										{result.competition_name}
									</a>
								</td>
								{#if isAverage}
									{#each result.times_list as time, timeIdx (timeIdx)}
										<td
											class="hidden px-4 py-3 text-right font-mono text-sm whitespace-nowrap text-secondary tabular-nums md:table-cell"
										>
											{renderTime(time)}
										</td>
									{/each}
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
				{#if totalPages > 1}
					<div class="border-t border-border px-4 py-3">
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
				<div class="p-12 text-center text-secondary">
					<h2 class="text-base font-semibold text-main">
						No results found for {eventName}
					</h2>
					<p class="mt-1 text-xs text-secondary">Try selecting a different event or adjusting your filters.</p>
				</div>
			{/if}
		</div>
	</div>
</div>
