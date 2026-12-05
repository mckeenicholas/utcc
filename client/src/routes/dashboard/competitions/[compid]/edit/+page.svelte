<script lang="ts">
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import authFetch from "#lib/authFetch.js";
import { fetchSessions } from "#lib/competitionSessionService.js";
import DateForm from "#lib/components/DateForm.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import { type Competition, type Session, studentDesignatorOptions } from "#lib/types.js";
import { BASE_URL, checkLoginStatus, fetchJson, toInt } from "#lib/utils.js";

const id = page.params.compid;

let competitionData: Competition | null = $state(null);
let isLoading = $state(true);
let currentErrorMessage = $state<string | null>(null);
let selectedEditSession: string = $state("-1");
let sessions: Session[] = $state([]);

const sessionOptions = $derived([
	{ label: "No Session", value: "-1" },
	...sessions.map((session) => ({ label: session.name, value: session.id.toString() })),
]);

onMount(async () => {
	try {
		const [competitionDataResponse, sessionsResponse, loggedIn] = await Promise.all([
			fetchJson<Competition>(`${BASE_URL}/api/competitions/${id}/`),
			fetchSessions(),
			checkLoginStatus(),
		]);

		if (!loggedIn) {
			goto("/dashboard/signin");
		}

		competitionData = competitionDataResponse;
		sessions = sessionsResponse;

		selectedEditSession = competitionData.session ? competitionData.session.toString() : "-1";
	} catch (error) {
		currentErrorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
		console.error(error);
	} finally {
		isLoading = false;
	}
});

const updateCompetitionData = async () => {
	if (!competitionData) {
		return;
	}

	currentErrorMessage = null;

	try {
		const sessionIdToSubmit = selectedEditSession === "-1" ? null : toInt(selectedEditSession);

		const payload = {
			date: competitionData.date,
			name: competitionData.name,
			session: sessionIdToSubmit,
			student_designator: competitionData.student_designator,
		};

		const response = await authFetch(`${BASE_URL}/api/competitions/${id}/`, {
			body: JSON.stringify(payload),
			headers: {
				"Content-Type": "application/json",
			},
			method: "PUT",
		});

		if (!response.ok) {
			const errorData = await response.json().catch(() => ({}));

			const errorMessage = Object.entries(errorData).reduce((prev, [field, msg]) => `${prev}\n${field}: ${msg}`, "");
			throw new Error(errorMessage);
		}

		goto("/dashboard/competitions");
	} catch (error) {
		currentErrorMessage = error instanceof Error ? error.message : "An update error occurred.";
		console.error(error);
	}
};
</script>

{#if isLoading}
	<div class="min-h-screen py-8">
		<div class="mx-auto max-w-2xl px-4">
			<div class="mb-6 flex flex-col gap-2" aria-hidden="true">
				<Skeleton class="h-3 w-36" />
				<Skeleton class="h-8 w-56 max-w-full" />
			</div>
			<div class="border border-border bg-surface p-6" aria-hidden="true">
				<Skeleton class="h-5 w-44" />
				<div class="mt-6 space-y-6">
					{#each Array.from({ length: 4 }) as _, index (index)}
						<div class="space-y-2">
							<Skeleton class="h-3 w-28" />
							<Skeleton class="h-9 w-full" />
						</div>
					{/each}
					<div class="flex gap-3 border-t border-border pt-4">
						<Skeleton class="h-8 w-28" />
						<Skeleton class="h-8 w-20" />
					</div>
				</div>
			</div>
		</div>
	</div>
{:else}
	<div class="min-h-screen py-8">
		<div class="mx-auto max-w-2xl px-4">
			<div class="mb-6 flex flex-col gap-2">
				<a
					href="/dashboard/competitions"
					class="text-xs font-semibold text-brand transition-colors hover:text-uoft-blue-80">← Back to Competitions</a
				>
				<h1 class="text-2xl font-bold tracking-tight text-main sm:text-3xl">Edit Competition</h1>
			</div>

			{#if currentErrorMessage}
				<div
					class="mb-6 rounded-sm border border-red-200 bg-red-50 p-3 text-xs font-medium text-uoft-warm-red dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400"
				>
					{currentErrorMessage}
				</div>
			{/if}

			{#if competitionData}
				<div class="border border-border bg-surface p-6">
					<h2 class="mb-6 text-base font-bold text-main">Competition Details</h2>

					<div class="space-y-6">
						<div>
							<label for="compname" class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase">
								Competition Name
							</label>
							<input
								id="compname"
								bind:value={competitionData.name}
								type="text"
								placeholder="Enter competition name"
								class="block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-sm text-main placeholder:text-muted focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
							/>
						</div>

						<div>
							<DateForm bind:selectedDate={competitionData.date} />
						</div>

						<div>
							<div class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase">
								Academic Session
							</div>
							<SelectMenu bind:value={selectedEditSession} options={sessionOptions} />
						</div>

						<div>
							<label
								for="comp-designator"
								class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase"
								>Student Designation</label
							>
							<div class="mt-1">
								<SelectMenu bind:value={competitionData.student_designator} options={studentDesignatorOptions} />
							</div>
						</div>

						<!-- Action Buttons -->
						<div class="flex space-x-3 border-t border-border pt-4">
							<button
								onclick={updateCompetitionData}
								class="inline-flex items-center rounded-sm bg-uoft-blue px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80 focus:outline-none dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
							>
								Save Changes
							</button>

							<a
								href="/dashboard/competitions"
								class="inline-flex items-center rounded-sm border border-border bg-surface px-4 py-2 text-xs font-medium text-secondary transition-colors hover:bg-surface-muted focus:outline-none"
							>
								Cancel
							</a>
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}
