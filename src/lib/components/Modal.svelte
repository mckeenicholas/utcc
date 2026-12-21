<script lang="ts">
import type { Snippet } from "svelte";
import { Portal } from "bits-ui";

interface Props {
	show: boolean;
	onClose: () => void;
	class?: string;
	children: Snippet;
}

const { show, onClose, class: className = "", children }: Props = $props();

$effect(() => {
	if (show) {
		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = originalOverflow;
		};
	}
});
</script>

{#if show}
	<Portal>
		<div
			class="fixed inset-0 z-50 flex h-full min-h-dvh w-full items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
			onclick={onClose}
			onkeydown={(e) => e.key === "Escape" && onClose()}
			aria-label="Close modal"
			role="button"
			tabindex="0"
		>
			<div
				class="w-full border border-border-strong bg-surface {className}"
				role="dialog"
				aria-modal="true"
				tabindex="0"
				onclick={(e) => e.stopPropagation()}
				onkeydown={(e) => e.key === "Escape" && onClose()}
			>
				{@render children()}
			</div>
		</div>
	</Portal>
{/if}
