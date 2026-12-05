<script lang="ts">
import { onMount, tick } from "svelte";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import authFetch from "#lib/authFetch.js";
import CreateUserModal from "#lib/components/CreateUserModal.svelte";
import ErrorMessage from "#lib/components/ErrorMessage.svelte";
import PageHeader from "#lib/components/PageHeader.svelte";
import ResultForm from "#lib/components/ResultForm.svelte";
import ResultsTable from "#lib/components/ResultsTable.svelte";
import SelectMenu from "#lib/components/SelectMenu.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonTable from "#lib/components/SkeletonTable.svelte";
import UserSearch from "#lib/components/UserSearch.svelte";
import { eventNames, type CompetitionResults, type Result, type User, type WCAEvent } from "#lib/types.js";
import { BASE_URL, checkLoginStatus, fetchJson, sortEvents } from "#lib/utils.js";

const compId = page.params.compid;
let competitionResults: CompetitionResults | null = $state(null);
let loading = $state(true);
let submitting = $state(false);
let errorMessage = $state<string | null>(null);
let editingResult: Result | null = $state(null);
let showCreateUserModal = $state(false);
let newUserName = $state("");
let userInputRawValue = $state("");

let selectedPersonId: number | null = $state(null);
let selectedPersonName = $state("");

let formData = $state({
	event: "333" as WCAEvent,
	round: 1,
	time1: 0,
	time2: 0,
	time3: 0,
	time4: 0,
	time5: 0,
});

const eventOptions = Object.entries(eventNames)
	.map(([key, name]) => ({
		label: name,
		value: key,
	}))
	.toSorted((a, b) => sortEvents(a.value as WCAEvent, b.value as WCAEvent));

const fetchData = async (background = true) => {
	loading = background;
	try {
		const [results, loggedIn] = await Promise.all([
			fetchJson<CompetitionResults>(`${BASE_URL}/api/competitions/${compId}/results/`),
			checkLoginStatus(),
		]);

		if (!loggedIn) {
			goto("/dashboard/signin");
		}

		competitionResults = results;
	} catch {
		errorMessage = "Failed to load competition data.";
	} finally {
		loading = false;
	}
};

onMount(fetchData);

const findResult = (personId: number, event: WCAEvent, round: number) => {
	if (!competitionResults) {
		return null;
	}

	const eventResult = competitionResults.results.find((er) => er.event === event);
	if (!eventResult) {
		return null;
	}

	const roundResult = eventResult.rounds.find((r) => r.round === round);
	if (!roundResult) {
		return null;
	}

	return roundResult.results.find((r) => r.person === personId);
};

$effect(() => {
	if (!selectedPersonId || !competitionResults) {
		resetFormTimes();
		editingResult = null;
		return;
	}

	const existing = findResult(selectedPersonId, formData.event, formData.round);
	if (existing) {
		formData.time1 = existing.times[0] || 0;
		formData.time2 = existing.times[1] || 0;
		formData.time3 = existing.times[2] || 0;
		formData.time4 = existing.times[3] || 0;
		formData.time5 = existing.times[4] || 0;
		// Convert to the Result format for editing
		editingResult = {
			average: existing.average,
			competition: Number(compId),
			event: formData.event,
			id: existing.id,
			person: existing.person,
			person_name: existing.person_name,
			round: formData.round,
			single: existing.single,
			time1: existing.times[0] || 0,
			time2: existing.times[1] || 0,
			time3: existing.times[2] || 0,
			time4: existing.times[3] || 0,
			time5: existing.times[4] || 0,
		};
	} else {
		resetFormTimes();
		editingResult = null;
	}
});

const focusFirstTimeField = async () => {
	await tick();
	const time1Input = document.querySelector<HTMLInputElement>("#time1");
	if (time1Input) {
		time1Input.focus();
		time1Input.select();
	}
	if (typeof requestAnimationFrame !== "undefined") {
		requestAnimationFrame(() => {
			const el = document.querySelector<HTMLInputElement>("#time1");
			if (el && document.activeElement !== el) {
				el.focus();
				el.select();
			}
		});
	}
};

const handleUserSelect = (user: User) => {
	selectedPersonId = user.id;
	selectedPersonName = user.name;
	focusFirstTimeField();
};

const handleClearUser = () => {
	selectedPersonId = null;
	selectedPersonName = "";
	userInputRawValue = "";
};

const handleAddUser = () => {
	newUserName = userInputRawValue;
	showCreateUserModal = true;
};

const handleUserCreated = (user: User) => {
	handleUserSelect(user);
};

const submitResult = async () => {
	if (!selectedPersonId) {
		errorMessage = "Please select a user";
		return;
	}
	submitting = true;
	const url = editingResult ? `${BASE_URL}/api/results/${editingResult.id}/` : `${BASE_URL}/api/results/`;
	const method = editingResult ? "PUT" : "POST";

	try {
		const response = await authFetch(url, {
			body: JSON.stringify({
				...formData,
				competition: Number(compId),
				person: selectedPersonId,
			}),
			headers: { "Content-Type": "application/json" },
			method,
		});

		if (!response.ok) {
			const data = await response.json().catch(() => ({}));
			throw new Error(data.detail || "Failed to submit result.");
		}

		resetForm();
		await fetchData(false);
	} catch (error) {
		errorMessage = error instanceof Error ? error.message : "Failed to submit result.";
	} finally {
		submitting = false;
	}
};

const editResult = (result: Result) => {
	window.scrollTo({ behavior: "smooth", top: 0 });

	editingResult = result;
	selectedPersonId = result.person;
	selectedPersonName = result.person_name;
	formData = { ...formData, ...result };
	focusFirstTimeField();
};

const deleteResult = async (resultId: number) => {
	if (!confirm("Are you sure?")) {
		return;
	}
	try {
		const response = await authFetch(`${BASE_URL}/api/results/${resultId}/`, {
			method: "DELETE",
		});

		if (!response.ok) {
			throw new Error("Failed to delete result.");
		}

		await fetchData(true);
	} catch (error) {
		errorMessage = error instanceof Error ? error.message : "Failed to delete result.";
	}
};

const resetForm = () => {
	handleClearUser();
	resetFormTimes();
	editingResult = null;
};

const resetFormTimes = () => {
	formData.time1 = 0;
	formData.time2 = 0;
	formData.time3 = 0;
	formData.time4 = 0;
	formData.time5 = 0;
};
</script>

<div class="min-h-screen py-8">
	<div class="mx-auto max-w-375 px-4">
		<PageHeader
			competition={competitionResults?.competition ?? null}
			backText="Back to competitions"
			backUrl="/dashboard/competitions"
		/>
		<ErrorMessage message={errorMessage} />

		<div class="grid grid-cols-1 gap-8 lg:grid-cols-4">
			<div class="lg:col-span-1">
				<div class="border border-border bg-surface p-5">
					<h2 class="mb-4 text-base font-bold text-main">
						{editingResult ? "Edit Results" : "Enter Results"}
					</h2>

					<div class="space-y-4">
						<div>
							<label for="event" class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase"
								>Event</label
							>
							<SelectMenu bind:value={formData.event} options={eventOptions} />
						</div>

						<div>
							<label for="round" class="mb-1 block text-xs font-semibold tracking-wider text-secondary uppercase"
								>Round</label
							>
							<input
								id="round"
								type="number"
								min="1"
								bind:value={formData.round}
								class="block w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-xs text-main focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
							/>
						</div>

						<div>
							<h3 class="mb-2 text-sm font-medium text-secondary">Select User</h3>
							<UserSearch
								value={selectedPersonName}
								onSelect={handleUserSelect}
								onClear={handleClearUser}
								onAddUser={handleAddUser}
								isEditMode={editingResult != null}
								userSelected={selectedPersonId != null}
								bind:searchTerm={userInputRawValue}
							/>
						</div>

						<ResultForm bind:formData {editingResult} {submitting} onSubmit={submitResult} onCancel={resetForm} />
					</div>
				</div>
			</div>
			<div class="lg:col-span-3">
				{#if loading}
					<div class="border border-border bg-surface p-5 sm:p-6" aria-hidden="true">
						<Skeleton class="h-5 w-36" />
						<div class="mt-5 space-y-5">
							{#each Array.from({ length: 2 }) as _, index (index)}
								<div>
									<div class="flex items-center gap-2 border-b border-border pb-2">
										<Skeleton class="h-4 w-4 rounded-full" />
										<Skeleton class="h-4 w-36 max-w-full" />
									</div>
									<SkeletonTable class="mt-3" rows={3} columns={6} />
								</div>
							{/each}
						</div>
					</div>
				{:else}
					<ResultsTable {competitionResults} onEdit={editResult} onDelete={deleteResult} />
				{/if}
			</div>
		</div>
	</div>
</div>

<CreateUserModal
	show={showCreateUserModal}
	initialName={newUserName}
	onClose={() => (showCreateUserModal = false)}
	onUserCreated={handleUserCreated}
/>
