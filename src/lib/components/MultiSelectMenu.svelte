<script lang="ts">
import type { ClassValue } from "svelte/elements";

interface Props {
	value: string[];
	options: { label: string; value: string }[];
	defaultMessage: string;
	ariaLabel: string;
	emptyMessage?: string;
	class?: ClassValue;
}

let {
	value = $bindable(),
	options,
	defaultMessage,
	ariaLabel,
	emptyMessage = "No options available",
	class: classProps,
}: Props = $props();

let isOpen = $state(false);

const toggleOption = (optionValue: string) => {
	value = value.includes(optionValue) ? value.filter((item) => item !== optionValue) : [...value, optionValue];
};

const selectedLabel = $derived.by(() => {
	if (value.length === 0 || (options.length > 0 && value.length === options.length)) {
		return defaultMessage;
	}

	const labels = options.filter((option) => value.includes(option.value)).map((option) => option.label);
	return labels.length > 0 ? labels.join(", ") : defaultMessage;
});
</script>

<div class="relative w-full min-w-44 select-none sm:w-44 {classProps}">
	<button
		type="button"
		onclick={() => (isOpen = !isOpen)}
		class="flex h-9 w-full cursor-pointer items-center justify-between rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-left text-xs font-medium text-main focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
		aria-label={ariaLabel}
	>
		<span class="truncate">{selectedLabel}</span>
		<svg
			class="ml-2 h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200"
			class:rotate-180={isOpen}
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
		</svg>
	</button>

	{#if isOpen}
		<button
			type="button"
			class="fixed inset-0 z-40 cursor-default"
			aria-label="Close dropdown"
			tabindex="-1"
			onclick={() => (isOpen = false)}
		></button>

		<div class="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-sm border border-border bg-surface py-1">
			{#if options.length === 0}
				<p class="px-3 py-1.5 text-xs text-secondary">{emptyMessage}</p>
			{:else}
				{#each options as option (option.value)}
					<button
						type="button"
						onclick={() => toggleOption(option.value)}
						class="flex w-full cursor-pointer items-center px-3 py-1.5 text-left text-xs text-main hover:bg-surface-muted focus:outline-none"
					>
						<input
							type="checkbox"
							checked={value.includes(option.value)}
							class="pointer-events-none mr-2 h-3.5 w-3.5 rounded-sm border-border-strong bg-surface text-uoft-blue focus:ring-brand"
							readonly
						/>
						<span class="truncate">{option.label}</span>
					</button>
				{/each}
			{/if}
		</div>
	{/if}
</div>
