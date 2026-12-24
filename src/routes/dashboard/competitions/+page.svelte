<script lang="ts">
import { untrack } from "svelte";
import { goto } from "$app/navigation";
import { getLocalTimeZone, today } from "@internationalized/date";
import DashboardCompetitionCard from "#lib/components/DashboardCompetitionCard.svelte";
import DashboardHeader from "#lib/components/DashboardHeader.svelte";
import DateForm from "#lib/components/DateForm.svelte";
import PaginationControls from "#lib/components/PaginationControls.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import SessionSelector from "#lib/components/SessionSelector.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonCompetitionList from "#lib/components/SkeletonCompetitionList.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import { createCompetitionAction, deleteCompetitionAction } from "#lib/remote/admin.remote.js";
import { listCompetitions } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import { type Competition, type Session, studentDesignatorOptions } from "#lib/types.js";
import { getTotalPages, PAGINATION_SIZE, toInt } from "#lib/utils.js";

let { data } = $props();
const initial = untrack(() => data.initialCompetitions);

let competitions: Competition[] = $state(initial.results);
const loading = createDelayedLoading();
let newCompName = $state("");
let selectedDate = $state<string>(today(getLocalTimeZone()).toString());
let currentPage = $state(1);
let totalPages = $state(getTotalPages(initial.count));
let hasNext = $state(Boolean(initial.next));
let hasPrevious = $state(Boolean(initial.previous));
let totalCount = $state(initial.count);
let selectedSession: string[] = $state([]);
let createCompSession = $state("-1");
let createCompDesignator = $state("UTSG");
const allSessions: Session[] = $derived(data.sessions);

const createSessionOptions = $derived([
	{ label: "No Session", value: "-1" },
	...allSessions.map((session) => ({ label: session.name, value: session.id.toString() })),
]);

const fetchCompetitions = async (page = 1) => {
	loading.start();

	try {
		const response = await loadQuery(listCompetitions({ page, sessionIds: [...selectedSession] }));
		competitions = response.results.toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

		currentPage = page;
		totalCount = response.count;
		hasNext = Boolean(response.next);
		hasPrevious = Boolean(response.previous);
		totalPages = getTotalPages(totalCount);
	} catch (error) {
		console.error("Failed to fetch competitions:", error);
	} finally {
		loading.stop();
	}
};

let filterInitialised = false;
$effect(() => {
	void selectedSession;
	if (!filterInitialised) {
		filterInitialised = true;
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

const goToPage = (pageNo: number) => {
	if (pageNo >= 1 && pageNo <= totalPages) {
		void fetchCompetitions(pageNo);
	}
};

const deleteCompetition = async (id: number) => {
	if (confirm("Are you sure you want to delete this competition?")) {
		try {
			await deleteCompetitionAction(id);
			competitions = competitions.filter((competition) => competition.id !== id);
			await fetchCompetitions(currentPage);
		} catch {
			alert("Failed to delete competition");
		}
	}
};

const createCompetition = async () => {
	const sessionIdToSubmit = createCompSession === "-1" ? null : toInt(createCompSession);

	try {
		const newCompetition = await createCompetitionAction({
			date: selectedDate,
			name: newCompName,
			session: sessionIdToSubmit,
			student_designator: createCompDesignator,
		});
		// Reset form
		newCompName = "";
		selectedDate = today(getLocalTimeZone()).toString();
		createCompSession = "-1";
		createCompDesignator = "UTSG";

		await goto(`/dashboard/competitions/${newCompetition.id}`);
	} catch {
		alert("Failed to create competition");
	}
};
</script>

<div class="min-h-screen py-8">
	<div class="mx-auto max-w-4xl px-4">
		<div class="mb-6">
			<DashboardHeader title="Competitions" showBack />
		</div>

		<div class="mb-6 border border-border bg-surface p-6">
			<h2 class="mb-4 text-base font-bold text-main">Add New Competition</h2>
			<div class="space-y-4">
				<div>
					<label for="new-comp-name" class="block text-xs font-semibold tracking-wider text-secondary uppercase"
						>Competition Name</label
					>
					<input
						id="new-comp-name"
						placeholder="Enter competition name"
						bind:value={newCompName}
						class="mt-1 block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-sm text-main placeholder:text-muted focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
					/>
				</div>
				<div>
					<DateForm bind:selectedDate />
				</div>
				<div class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase">Academic Session</div>
				<SelectMenu bind:value={createCompSession} options={createSessionOptions} />
				<div>
					<label for="new-comp-designator" class="block text-xs font-semibold tracking-wider text-secondary uppercase"
						>Student Designation</label
					>
					<div class="mt-1">
						<SelectMenu bind:value={createCompDesignator} options={studentDesignatorOptions} />
					</div>
				</div>
				<button
					onclick={createCompetition}
					disabled={!newCompName || !selectedDate}
					class="w-full rounded-sm bg-uoft-blue px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80 disabled:opacity-50 dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
				>
					Create Competition
				</button>
			</div>
		</div>

		{#if loading.visible}
			<div class="mt-6 mb-8">
				<div class="mb-4 flex items-center justify-between border-b border-border pb-2" aria-hidden="true">
					<Skeleton class="h-3 w-28" />
					<Skeleton class="h-9 w-44" />
				</div>
				<SkeletonCompetitionList count={4} actions={4} showEvents={false} />
			</div>
		{:else}
			<div class="mt-6 mb-8">
				<div class="mb-4 flex items-center justify-between border-b border-border pb-2">
					<span class="text-xs font-semibold tracking-wider text-secondary uppercase">All Competitions</span>
					<SessionSelector bind:value={selectedSession} sessionData={allSessions} />
				</div>

				{#if competitions.length === 0}
					<div class="border border-border bg-surface p-12 text-center text-xs text-secondary">
						No competitions found for the selected filter.
					</div>
				{:else}
					<div class="grid gap-3">
						{#each competitions as competition (competition.id)}
							<DashboardCompetitionCard {competition} onDeleteCompetition={deleteCompetition} />
						{/each}
					</div>
					{#if totalPages > 1}
						<div class="mt-4 border border-border bg-surface p-4">
							<PaginationControls
								{currentPage}
								{totalPages}
								{hasNext}
								{hasPrevious}
								{totalCount}
								itemsPerPage={PAGINATION_SIZE}
								onNext={goToNextPage}
								onPrevious={goToPreviousPage}
								onPageChange={goToPage}
							/>
						</div>
					{/if}
				{/if}
			</div>
		{/if}
	</div>
</div>
