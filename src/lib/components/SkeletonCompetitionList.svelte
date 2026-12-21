<script lang="ts">
import type { ClassValue } from "svelte/elements";
import Skeleton from "./Skeleton.svelte";

let {
	count = 5,
	actions = 1,
	showEvents = true,
	class: classProps = "",
}: {
	count?: number;
	actions?: number;
	showEvents?: boolean;
	class?: ClassValue;
} = $props();
</script>

<div aria-hidden="true" class="space-y-3 {classProps}">
	{#each Array.from({ length: count }) as _, index (index)}
		<div class="border border-border bg-surface p-4 sm:p-5">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="min-w-0 flex-1">
					<div class="flex items-center gap-2">
						<Skeleton class="h-4 w-20" />
						<Skeleton class="h-4 w-24" />
					</div>
					<Skeleton class="mt-2 h-5 w-2/3 max-w-72" />
					{#if showEvents}
						<div class="mt-3 flex items-center gap-1.5">
							{#each Array.from({ length: 5 }) as _, event (event)}
								<Skeleton class="h-4 w-4 rounded-full" />
							{/each}
						</div>
					{/if}
				</div>
				<div class="flex shrink-0 flex-wrap gap-2">
					{#each Array.from({ length: actions }) as _, action (action)}
						<Skeleton class="h-8 w-20" />
					{/each}
				</div>
			</div>
		</div>
	{/each}
</div>
