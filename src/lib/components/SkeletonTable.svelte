<script lang="ts">
import type { ClassValue } from "svelte/elements";
import Skeleton from "./Skeleton.svelte";

let {
	rows = 6,
	columns = 4,
	bordered = true,
	showHeader = true,
	class: classProps = "",
}: {
	rows?: number;
	columns?: number;
	bordered?: boolean;
	showHeader?: boolean;
	class?: ClassValue;
} = $props();

const gridTemplateColumns = $derived.by(() => {
	if (columns <= 1) {
		return "minmax(0, 1fr)";
	}
	if (columns === 2) {
		return "2rem minmax(0, 1fr)";
	}
	return `2rem minmax(0, 1.5fr) repeat(${columns - 2}, minmax(0, 1fr))`;
});
</script>

<div aria-hidden="true" class="overflow-hidden bg-surface {bordered ? 'border border-border' : ''} {classProps}">
	{#if showHeader}
		<div
			class="grid items-center gap-2 border-b border-border bg-surface-subtle px-4 py-3 sm:gap-4 sm:px-5"
			style="grid-template-columns: {gridTemplateColumns}"
		>
			{#each Array.from({ length: columns }) as _, index (index)}
				<Skeleton class="h-3 w-full" />
			{/each}
		</div>
	{/if}
	<div class="divide-y divide-border">
		{#each Array.from({ length: rows }) as _, row (row)}
			<div
				class="grid items-center gap-2 px-4 py-3 sm:gap-4 sm:px-5"
				style="grid-template-columns: {gridTemplateColumns}"
			>
				{#each Array.from({ length: columns }) as _, column (column)}
					<Skeleton class="h-4 w-full" />
				{/each}
			</div>
		{/each}
	</div>
</div>
