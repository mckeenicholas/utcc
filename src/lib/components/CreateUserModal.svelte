<script lang="ts">
import { createUser } from "#lib/remote/admin.remote.js";
import { studentDesignatorOptions } from "#lib/types.js";
import Modal from "./Modal.svelte";
import SelectMenu from "./SelectMenu.svelte";

let {
	show,
	initialName = $bindable(""),
	onClose,
	onUserCreated,
}: {
	show: boolean;
	initialName?: string;
	onClose: () => void;
	onUserCreated: (user: { id: number; name: string }) => void;
} = $props();

let creatingUser = $state(false);
let studentDesignator = $state("UTSG");

const handleCreateUser = async () => {
	if (!initialName.trim()) {
		return;
	}
	creatingUser = true;

	try {
		const newUser = await createUser({
			name: initialName,
			student_designator: studentDesignator,
		});
		onUserCreated(newUser);
		onClose();
	} catch (error) {
		console.error("Failed to create user:", error);
	} finally {
		creatingUser = false;
	}
};
</script>

<Modal {show} {onClose} class="max-w-md p-6">
	<h3 class="mb-4 text-base font-bold text-main">Add New Competitor</h3>
	<div class="space-y-4">
		<div>
			<label for="user-name" class="block text-xs font-semibold tracking-wider text-secondary uppercase"
				>Person Name</label
			>
			<input
				type="text"
				id="user-name"
				bind:value={initialName}
				placeholder="Enter competitor name"
				class="mt-1 w-full rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-sm text-main placeholder:text-muted focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
			/>
		</div>
		<div>
			<label for="student-status" class="block text-xs font-semibold tracking-wider text-secondary uppercase">
				Designation
			</label>
			<div class="mt-1">
				<SelectMenu bind:value={studentDesignator} options={studentDesignatorOptions} />
			</div>
		</div>
	</div>

	<div class="mt-6 flex justify-end space-x-2 border-t border-border pt-4">
		<button
			type="button"
			onclick={onClose}
			class="rounded-sm border border-border bg-surface px-3 py-1.5 text-xs font-medium text-secondary transition-colors hover:bg-surface-muted"
		>
			Cancel
		</button>
		<button
			type="button"
			onclick={handleCreateUser}
			disabled={creatingUser || !initialName.trim()}
			class="rounded-sm bg-uoft-blue px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-uoft-blue-80 disabled:opacity-50 dark:border dark:border-blue-500/30 dark:hover:bg-blue-900"
		>
			{creatingUser ? "Creating..." : "Create Competitor"}
		</button>
	</div>
</Modal>
