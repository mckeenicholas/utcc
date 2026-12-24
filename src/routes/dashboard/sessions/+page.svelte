<script lang="ts">
import { untrack } from "svelte";
import AddSessionForm from "#lib/components/AddSessionForm.svelte";
import DashboardHeader from "#lib/components/DashboardHeader.svelte";
import SessionCard from "#lib/components/SessionCard.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonList from "#lib/components/SkeletonList.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import {
	createSession as createSessionAction,
	deleteSession as deleteSessionAction,
	updateSession as updateSessionAction,
} from "#lib/remote/admin.remote.js";
import { listSessions } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import type { Session } from "#lib/types.js";

let { data } = $props();
let sessions: Session[] = $state(untrack(() => data.initialSessions));
const loading = createDelayedLoading();

const loadSessions = async () => {
	loading.start();
	try {
		sessions = await loadQuery(listSessions());
	} catch (error) {
		console.error("Failed to load sessions:", error);
		sessions = [];
	} finally {
		loading.stop();
	}
};

const handleAddSession = async (name: string, date: string) => {
	try {
		await createSessionAction({ name, start_date: date });
		await loadSessions();
	} catch (error) {
		console.error("Failed to add session:", error);
		alert("Failed to add session");
	}
};

const handleSaveSession = async (sessionId: number, name: string, date: string) => {
	try {
		await updateSessionAction({ id: sessionId, name, start_date: date });
		sessions = sessions
			.map((s) => (s.id === sessionId ? { id: s.id, name, start_date: date } : s))
			.toSorted((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());
	} catch (error) {
		console.error("Failed to update session:", error);
		alert("Failed to update session");
	}
};

const handleDeleteSession = async (sessionId: number) => {
	if (confirm("Are you sure you want to delete this session?")) {
		try {
			await deleteSessionAction(sessionId);
			sessions = sessions.filter((s) => s.id !== sessionId);
		} catch (error) {
			console.error("Failed to delete session:", error);
			alert("Failed to delete session");
		}
	}
};
</script>

<div class="min-h-screen py-8">
	<div class="mx-auto max-w-4xl px-4">
		<div class="mb-6">
			<DashboardHeader title="Session Management" showBack />
		</div>

		<AddSessionForm onAddSession={handleAddSession} />

		{#if loading.visible}
			<div class="mt-6" aria-hidden="true">
				<div class="mb-3 flex items-center border-b border-border pb-2">
					<Skeleton class="h-3 w-28" />
				</div>
				<SkeletonList count={4} actions={3} />
			</div>
		{:else if sessions.length > 0}
			<div class="mt-6 space-y-3">
				<div class="flex items-center justify-between border-b border-border pb-2">
					<span class="text-xs font-semibold tracking-wider text-secondary uppercase">
						All Sessions ({sessions.length} total)
					</span>
				</div>
				<div class="space-y-3">
					{#each sessions as session (session.id)}
						<SessionCard {session} onDelete={handleDeleteSession} onSave={handleSaveSession} />
					{/each}
				</div>
			</div>
		{:else}
			<div class="border border-border bg-surface p-12 text-center text-xs text-secondary">No sessions found</div>
		{/if}
	</div>
</div>
