<script lang="ts">
import type { ClassValue } from "svelte/elements";

let { class: classProps = "" }: { class?: ClassValue } = $props();
</script>

<div aria-hidden="true" class="animate-pulse rounded-sm bg-surface-muted {classProps}"></div>
