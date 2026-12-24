<script lang="ts">
import { untrack } from "svelte";
import CompetitionResultsTable from "#lib/components/CompetitionResultsTable.svelte";
import PersonalRecordsTable from "#lib/components/PersonalRecordsTable.svelte";
import SessionSelector from "#lib/components/SessionSelector.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonTable from "#lib/components/SkeletonTable.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import { personProfile } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import { type ProfileResponse, type Session, type UserProfileResponse, type WCAEvent } from "#lib/types.js";
import { generateRecordsForEvent, getDefaultEvent, processPersonalRecords, sortEvents } from "#lib/utils.js";

let { data } = $props();
const personId = $derived(data.personId);

const toDisplayProfile = (response: ProfileResponse) => {
	const personalRecords = processPersonalRecords(response.records);
	const resultsTableContent = response.results.map(generateRecordsForEvent);
	const profile: UserProfileResponse = {
		name: response.person.name,
		records: personalRecords,
		results: resultsTableContent,
	};
	return {
		profile,
		sessions: response.person.sessions,
		events: resultsTableContent.map((result) => result.event).toSorted(sortEvents),
	};
};

const initial = untrack(() => toDisplayProfile(data.profile));
let selectedSession: string[] = $state([]);
let profileResults = $state<UserProfileResponse | null>(initial.profile);
let allSessions: Session[] = $state(initial.sessions);
const initialEvents = initial.events;
let selectedEvent: WCAEvent = $state(getDefaultEvent(initialEvents));
const loading = createDelayedLoading();
let error = $state("");

const fetchProfileResults = async (sessionIds: string[]) => {
	loading.start();
	error = "";
	try {
		const response = await loadQuery(personProfile({ personId, sessionIds }));
		if (!response) {
			error = "Unable to fetch user profile.";
			return;
		}
		const display = toDisplayProfile(response);
		allSessions = display.sessions;
		profileResults = display.profile;
		if (display.events.length > 0 && !display.events.includes(selectedEvent)) {
			selectedEvent = getDefaultEvent(display.events);
		}
	} catch {
		error = "Unable to fetch user profile.";
	} finally {
		loading.stop();
	}
};

let sessionInitialised = false;
$effect(() => {
	void selectedSession;
	if (!sessionInitialised) {
		sessionInitialised = true;
		return;
	}
	void fetchProfileResults([...selectedSession]);
});
</script>

<svelte:head>
	<title>
		{profileResults?.name ? `${profileResults.name} | Results` : "Competitor Profile"} | U of T Cube Club
	</title>
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		{#if error}
			<div class="border border-red-200 bg-surface p-8 text-center sm:p-12 dark:border-red-900/60">
				<div
					class="mx-auto flex h-10 w-10 items-center justify-center rounded-sm bg-red-50 text-uoft-warm-red dark:bg-red-950/40 dark:text-red-400"
				>
					<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
						></path>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">{error}</h3>
				<p class="mt-1 text-xs text-secondary">Could not retrieve competitor data from the server.</p>
			</div>
		{:else if loading.visible}
			<div aria-hidden="true">
				<div class="mb-6">
					<Skeleton class="h-3 w-32" />
					<Skeleton class="mt-2 h-8 w-56 max-w-full" />
					<Skeleton class="mt-2 h-4 w-48" />
				</div>
				<div class="mb-6 flex items-center gap-3 border border-border bg-surface p-4 sm:p-5">
					<Skeleton class="h-3 w-16" />
					<Skeleton class="h-9 w-44" />
				</div>
				<SkeletonTable class="mb-6" rows={5} columns={3} />
				<SkeletonTable rows={6} columns={6} />
			</div>
		{:else if profileResults}
			<!-- Header -->
			<div class="mb-6">
				<div class="flex items-center gap-2">
					<a href="/persons" class="text-xs font-semibold text-brand hover:underline">← All Competitors</a>
				</div>
				<h1 class="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">
					{profileResults.name}
				</h1>
				<p class="mt-1 text-sm text-secondary">Member Competition Profile & Solves</p>
			</div>

			{#if allSessions.length}
				<!-- Filter Toolbar -->
				<div class="mb-6 flex flex-wrap items-center gap-3 border border-border bg-surface p-4 sm:p-5">
					<span class="text-xs font-semibold tracking-wider text-secondary uppercase">Session:</span>
					<SessionSelector bind:value={selectedSession} sessionData={allSessions} />
				</div>
			{/if}

			<!-- Personal Records -->
			{#if profileResults.records.length}
				<div class="mb-6">
					<PersonalRecordsTable records={profileResults.records} />
				</div>
			{/if}

			<!-- Competition Results -->
			<div>
				<CompetitionResultsTable results={profileResults.results} bind:selectedEvent />
			</div>
		{/if}
	</div>
</div>
