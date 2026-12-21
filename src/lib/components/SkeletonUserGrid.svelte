<script lang="ts">
import type { ClassValue } from "svelte/elements";
import Skeleton from "./Skeleton.svelte";

let { count = 9, class: classProps = "" }: { count?: number; class?: ClassValue } = $props();
</script>

<div aria-hidden="true" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 {classProps}">
	{#each Array.from({ length: count }) as _, index (index)}
		<div class="flex items-center justify-between border border-border bg-surface p-3">
			<div class="flex min-w-0 items-center gap-3">
				<Skeleton class="h-8 w-8 shrink-0" />
				<div class="min-w-0 space-y-2">
					<Skeleton class="h-4 w-32 max-w-full" />
					<Skeleton class="h-3 w-14" />
				</div>
			</div>
			<Skeleton class="h-4 w-4 shrink-0" />
		</div>
	{/each}
</div>
