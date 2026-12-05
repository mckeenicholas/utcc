<script lang="ts">
import { onMount } from "svelte";
import { fetchSessions } from "#lib/competitionSessionService.js";
import RecordRow from "#lib/components/RecordRow.svelte";
import SessionSelector from "#lib/components/SessionSelector.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonTable from "#lib/components/SkeletonTable.svelte";
import UofTSelector from "#lib/components/UofTSelector.svelte";
import {
	eventNames,
	eventSolves,
	type EventRecords,
	type RecordsApiResponse,
	type Session,
	type StudentStatus,
	type WCAEvent,
} from "#lib/types.js";
import { fetchJson, recordsURL, sortEvents } from "#lib/utils.js";

let recordsAPIResponse: RecordsApiResponse | null = $state(null);
let selectedSession: string[] = $state([]);
let studentStatus: StudentStatus = $state([]);
let sessions: Session[] = $state([]);
let loading = $state(true);

const sessionRecordsURL = (sessionIds: string[], uoftStatus: StudentStatus) => {
	const url = new URL(recordsURL);
	sessionIds.forEach((sessionId) => {
		url.searchParams.append("session_id", sessionId);
	});

	if (uoftStatus.length > 0) {
		uoftStatus.forEach((status) => {
			url.searchParams.append("uoft", status);
		});
	}

	return url;
};

$effect(() => {
	fetchRecords(selectedSession, studentStatus);
});

const fetchRecords = async (sessionIds: string[], uoftStatus: StudentStatus) => {
	try {
		loading = true;
		recordsAPIResponse = await fetchJson<RecordsApiResponse>(sessionRecordsURL(sessionIds, uoftStatus));
	} catch (error) {
		console.error("Failed to fetch records:", error);
	} finally {
		loading = false;
	}
};

onMount(async () => {
	sessions = await fetchSessions();
});

const recordsDisplay = $derived.by(() => {
	if (!recordsAPIResponse) {
		return [];
	}

	const recordEntries = Object.entries(recordsAPIResponse) as [WCAEvent, EventRecords][];
	recordEntries.sort((a, b) => sortEvents(a[0] as WCAEvent, b[0] as WCAEvent));
	return recordEntries;
});
</script>

<svelte:head>
	<title>Club Records | University of Toronto Cube Club</title>
	<meta name="description" content="Current records from University of Toronto Rubik's Cube Club." />
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		<!-- Header -->
		<div class="mb-6">
			<h1 class="text-2xl font-bold tracking-tight text-main sm:text-3xl">Club Records</h1>
			<p class="mt-1 text-sm text-secondary">Fastest official times set at club-sanctioned competitions.</p>
		</div>

		<!-- Filter Toolbar -->
		<div class="mb-6 flex flex-wrap items-center gap-4 border border-border bg-surface p-4 sm:p-5">
			<span class="text-xs font-semibold tracking-wider text-secondary uppercase">Filter:</span>
			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Session:</span>
				<SessionSelector bind:value={selectedSession} sessionData={sessions} />
			</div>
			<div class="flex items-center gap-2">
				<span class="text-xs font-medium text-secondary">Status:</span>
				<UofTSelector bind:status={studentStatus} />
			</div>
		</div>

		{#if loading}
			<div class="space-y-6" aria-hidden="true">
				{#each Array.from({ length: 3 }) as _, index (index)}
					<div class="overflow-hidden border border-border bg-surface">
						<div class="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-4 py-2.5 sm:px-5">
							<Skeleton class="h-4 w-4 rounded-full" />
							<Skeleton class="h-4 w-36 max-w-full" />
						</div>
						<SkeletonTable rows={2} columns={9} bordered={false} />
					</div>
				{/each}
			</div>
		{:else if recordsDisplay.length > 0}
			<div class="space-y-6">
				{#each recordsDisplay as [eventKey, eventRecords] (eventKey)}
					<div class="overflow-hidden border border-border bg-surface">
						<div class="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-4 py-2.5 sm:px-5">
							<span class="cubing-icon event-{eventKey} text-base text-brand"></span>
							<h2 class="text-sm font-bold tracking-tight text-main">{eventNames[eventKey]}</h2>
						</div>
						<div class="overflow-x-auto">
							<table class="min-w-full divide-y divide-border">
								<thead class="bg-surface-subtle">
									<tr>
										<th class="w-24 px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-secondary uppercase"
											>Type</th
										>
										<th class="px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-secondary uppercase"
											>Name</th
										>
										<th class="px-4 py-2.5 text-left text-xs font-semibold tracking-wider text-secondary uppercase"
											>Competition</th
										>
										<th class="px-4 py-2.5 text-right text-xs font-semibold tracking-wider text-brand uppercase"
											>Result</th
										>
										{#each Array.from({ length: eventSolves[eventKey]! }).keys() as idx (idx)}
											<th
												class="hidden px-4 py-2.5 text-right text-xs font-semibold tracking-wider text-secondary uppercase md:table-cell"
											>
												Solve {idx + 1}
											</th>
										{/each}
									</tr>
								</thead>
								<tbody class="divide-y divide-border bg-surface">
									{#if eventRecords.single}
										{#each eventRecords.single as record, idx (record.person + "-" + record.competition_id + "-" + idx)}
											<RecordRow
												{record}
												{eventKey}
												type="Single"
												showType={idx === 0}
												tied={eventRecords.single.length > 1}
											/>
										{/each}
									{/if}
									{#if eventRecords.average}
										{#each eventRecords.average as record, idx (record.person + "-" + record.competition_id + "-" + idx)}
											<RecordRow
												{record}
												{eventKey}
												type="Average"
												showType={idx === 0}
												tied={eventRecords.average.length > 1}
											/>
										{/each}
									{/if}
								</tbody>
							</table>
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<div class="border border-border bg-surface p-12 text-center">
				<div class="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-surface-muted text-secondary">
					<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
						/>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">No Records Found</h3>
				<p class="mt-1 text-xs text-secondary">There are no records matching the selected session or status filter.</p>
			</div>
		{/if}
	</div>
</div>
