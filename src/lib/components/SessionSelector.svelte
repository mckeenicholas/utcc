<script lang="ts">
import type { ClassValue } from "svelte/elements";
import type { Session } from "#lib/types.js";
import MultiSelectMenu from "./MultiSelectMenu.svelte";

let {
	value = $bindable(),
	defaultMessage = "All sessions",
	class: classProps,
	sessionData,
}: {
	value: string[];
	defaultMessage?: string;
	class?: ClassValue;
	sessionData: Session[];
} = $props();

const options = $derived(sessionData.map((session) => ({ label: session.name, value: session.id.toString() })));
</script>

<MultiSelectMenu
	bind:value
	{options}
	{defaultMessage}
	class={classProps}
	ariaLabel="Select sessions"
	emptyMessage="No sessions available"
/>
