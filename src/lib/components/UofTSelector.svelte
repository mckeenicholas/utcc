<script lang="ts">
import { studentDesignatorOptions, type StudentStatus } from "#lib/types.js";
import MultiSelectMenu from "./MultiSelectMenu.svelte";

let { status = $bindable() }: { status: StudentStatus } = $props();
</script>

<MultiSelectMenu
	bind:value={status}
	options={studentDesignatorOptions}
	defaultMessage="All Students"
	ariaLabel="Select student designation"
/>
