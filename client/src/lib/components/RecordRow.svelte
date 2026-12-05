<script lang="ts">
import type { RecordInstance, WCAEvent } from "#lib/types.js";
import { getMeanType, renderTime } from "#lib/utils.js";

const {
	record,
	eventKey,
	type,
	showType = true,
	tied = false,
}: {
	record: RecordInstance | undefined;
	eventKey: WCAEvent;
	type: "Single" | "Average";
	showType?: boolean;
	tied?: boolean;
} = $props();

const recordType = $derived.by(() => {
	if (type === "Single") {
		return "Single";
	}

	return getMeanType(eventKey);
});
</script>

{#if record}
	<tr class="transition-colors hover:bg-surface-muted">
		<td class="px-4 py-2.5 text-xs font-semibold tracking-wider whitespace-nowrap text-secondary uppercase">
			{#if showType}
				<span class="inline-flex items-center gap-1.5">
					{recordType}
					{#if tied}
						<span class="rounded-sm bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-secondary normal-case">
							Tied
						</span>
					{/if}
				</span>
			{/if}
		</td>

		<td class="px-4 py-2.5 text-left text-sm font-medium whitespace-nowrap text-main">
			<a href="/persons/{record.person}" class="transition-colors hover:text-brand hover:underline">
				{record.person_name}
			</a>
		</td>
		<td class="px-4 py-2.5 text-left text-sm whitespace-nowrap text-secondary">
			<a class="transition-colors hover:text-brand hover:underline" href="/competitions/{record.competition_id}">
				{record.competition_name}
			</a>
		</td>
		<td class="px-4 py-2.5 text-right font-mono text-sm font-bold whitespace-nowrap text-brand tabular-nums">
			{renderTime(record.result)}
		</td>
		{#each record.times_list as time, timeIdx (timeIdx)}
			<td
				class="hidden px-4 py-2.5 text-right font-mono text-sm whitespace-nowrap text-secondary tabular-nums md:table-cell"
			>
				{renderTime(time)}
			</td>
		{/each}
	</tr>
{/if}
