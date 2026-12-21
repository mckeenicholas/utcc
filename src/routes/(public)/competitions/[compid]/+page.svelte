<script lang="ts">
import CompetitionResultsDisplay from "#lib/components/CompetitionResultsDisplay.svelte";
import CompetitionScrambleTable from "#lib/components/CompetitionScrambleTable.svelte";
import UofTSelector from "#lib/components/UofTSelector.svelte";
import { filterResultsByStudentStatus } from "#lib/results.js";
import type { CompetitionResults, StudentStatus } from "#lib/types.js";
import { formatCompetitionDate } from "#lib/utils.js";

let { data } = $props();

let studentStatus: StudentStatus = $state([]);
const results: CompetitionResults = $derived(data.results);
const filteredResults: CompetitionResults | null = $derived(filterResultsByStudentStatus(results, studentStatus));
</script>

<svelte:head>
	<title>{results.competition.name} | Results | U of T Cube Club</title>
</svelte:head>

<div class="py-8 pb-16">
	<div class="mx-auto max-w-6xl px-4 sm:px-6">
		{#if filteredResults}
			<div class="mb-6">
				<div class="flex items-center gap-2">
					<a href="/competitions" class="text-xs font-semibold text-brand hover:underline">← All Competitions</a>

					<span class="text-xs text-muted">•</span>
					{#if filteredResults.competition.session_name}
						<span class="rounded-sm bg-surface-muted px-2 py-0.5 text-xs font-semibold text-brand">
							{filteredResults.competition.session_name}
						</span>
					{/if}
					<span class="text-xs text-secondary">
						{formatCompetitionDate(filteredResults.competition.date)}
					</span>
				</div>
				<h1 class="mt-1 text-2xl font-bold tracking-tight text-main sm:text-3xl">
					{filteredResults.competition.name}
				</h1>
			</div>

			<!-- Filter Toolbar -->
			<div class="mb-6 flex flex-wrap items-center gap-3 border border-border bg-surface p-4 sm:p-5">
				<span class="text-xs font-semibold tracking-wider text-secondary uppercase">Status:</span>
				<UofTSelector bind:status={studentStatus} />
			</div>

			<CompetitionResultsDisplay competitionResults={filteredResults} />
			<div class="mt-8"><CompetitionScrambleTable results={results.results} /></div>
		{:else}
			<div class="border border-border bg-surface p-12 text-center">
				<div class="mx-auto flex h-10 w-10 items-center justify-center rounded-sm bg-surface-muted text-secondary">
					<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
						></path>
					</svg>
				</div>
				<h3 class="mt-3 text-base font-bold text-main">Competition Not Found</h3>
				<p class="mt-1 text-xs text-secondary">The requested competition could not be found or failed to load.</p>
			</div>
		{/if}
	</div>
</div>
