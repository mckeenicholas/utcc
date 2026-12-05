<script lang="ts">
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import DashboardHeader from "#lib/components/DashboardHeader.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import { checkLoginStatus } from "#lib/utils.js";

let loading = $state(true);

onMount(async () => {
	const loggedIn = await checkLoginStatus();

	if (!loggedIn) {
		goto("/dashboard/signin");
		return;
	}

	loading = false;
});
</script>

{#if loading}
	<div class="py-8 pb-16">
		<div class="mx-auto max-w-5xl px-4 sm:px-6">
			<div class="border-b border-border pb-5" aria-hidden="true">
				<Skeleton class="h-8 w-64 max-w-full" />
			</div>
			<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
				{#each Array.from({ length: 3 }) as _, index (index)}
					<div class="border border-border bg-surface p-5">
						<Skeleton class="h-8 w-8" />
						<Skeleton class="mt-4 h-5 w-32 max-w-full" />
						<Skeleton class="mt-3 h-3 w-full" />
						<Skeleton class="mt-2 h-3 w-4/5" />
						<Skeleton class="mt-5 h-4 w-32" />
					</div>
				{/each}
			</div>
		</div>
	</div>
{:else}
	<div class="py-8 pb-16">
		<div class="mx-auto max-w-5xl px-4 sm:px-6">
			<!-- Header -->
			<DashboardHeader title="Club Administration" />

			<!-- Management Cards -->
			<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<!-- Competition Management Card -->
				<a
					href="/dashboard/competitions"
					class="group flex flex-col justify-between border border-border bg-surface p-5 transition-colors hover:border-uoft-blue dark:hover:border-blue-400"
				>
					<div>
						<div
							class="flex h-8 w-8 items-center justify-center rounded-sm bg-surface-muted text-brand transition-colors group-hover:bg-uoft-blue group-hover:text-white dark:group-hover:bg-blue-600"
						>
							<span class="cubing-icon event-333 text-base"></span>
						</div>
						<h2
							class="mt-3 text-base font-bold text-main transition-colors group-hover:text-uoft-blue dark:group-hover:text-blue-300"
						>
							Competitions
						</h2>
						<p class="mt-1 text-xs text-secondary">Create, manage, and enter competition solve results.</p>
					</div>
					<div
						class="mt-4 flex items-center text-xs font-semibold text-brand transition-colors group-hover:text-secondary-cyan dark:group-hover:text-cyan-300"
					>
						Manage Competitions &rarr;
					</div>
				</a>

				<!-- User Management Card -->
				<a
					href="/dashboard/users"
					class="group flex flex-col justify-between border border-border bg-surface p-5 transition-colors hover:border-uoft-blue dark:hover:border-blue-400"
				>
					<div>
						<div
							class="flex h-8 w-8 items-center justify-center rounded-sm bg-surface-muted text-brand transition-colors group-hover:bg-uoft-blue group-hover:text-white dark:group-hover:bg-blue-600"
						>
							<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
								/>
							</svg>
						</div>
						<h2
							class="mt-3 text-base font-bold text-main transition-colors group-hover:text-uoft-blue dark:group-hover:text-blue-300"
						>
							Members & Users
						</h2>
						<p class="mt-1 text-xs text-secondary">Register new competitors and edit student status.</p>
					</div>
					<div
						class="mt-4 flex items-center text-xs font-semibold text-brand transition-colors group-hover:text-secondary-cyan dark:group-hover:text-cyan-300"
					>
						Manage Users &rarr;
					</div>
				</a>

				<!-- Session Management Card -->
				<a
					href="/dashboard/sessions"
					class="group flex flex-col justify-between border border-border bg-surface p-5 transition-colors hover:border-uoft-blue dark:hover:border-blue-400"
				>
					<div>
						<div
							class="flex h-8 w-8 items-center justify-center rounded-sm bg-surface-muted text-brand transition-colors group-hover:bg-uoft-blue group-hover:text-white dark:group-hover:bg-blue-600"
						>
							<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									stroke-width="2"
									d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
								/>
							</svg>
						</div>
						<h2
							class="mt-3 text-base font-bold text-main transition-colors group-hover:text-uoft-blue dark:group-hover:text-blue-300"
						>
							Academic Sessions
						</h2>
						<p class="mt-1 text-xs text-secondary">Configure Fall, Winter, and Summer term periods.</p>
					</div>
					<div
						class="mt-4 flex items-center text-xs font-semibold text-brand transition-colors group-hover:text-secondary-cyan dark:group-hover:text-cyan-300"
					>
						Manage Sessions &rarr;
					</div>
				</a>
			</div>
		</div>
	</div>
{/if}
