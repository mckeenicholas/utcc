<script lang="ts">
import type { ClassValue } from "svelte/elements";
import Skeleton from "./Skeleton.svelte";

let {
	count = 5,
	avatar = true,
	actions = 2,
	class: classProps = "",
}: {
	count?: number;
	avatar?: boolean;
	actions?: number;
	class?: ClassValue;
} = $props();
</script>

<div aria-hidden="true" class="space-y-3 {classProps}">
	{#each Array.from({ length: count }) as _, index (index)}
		<div class="border border-border bg-surface p-4">
			<div class="flex items-center justify-between gap-4">
				<div class="flex min-w-0 items-center gap-3">
					{#if avatar}
						<Skeleton class="h-8 w-8 shrink-0" />
					{/if}
					<div class="min-w-0 flex-1 space-y-2">
						<Skeleton class="h-4 w-40 max-w-full" />
						<Skeleton class="h-3 w-28 max-w-full" />
					</div>
				</div>
				{#if actions > 0}
					<div class="flex shrink-0 gap-2">
						{#each Array.from({ length: actions }) as _, action (action)}
							<Skeleton class="h-7 w-16" />
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/each}
</div>
