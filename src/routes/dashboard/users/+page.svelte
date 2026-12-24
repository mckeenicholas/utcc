<script lang="ts">
import { untrack } from "svelte";
import AddUserForm from "#lib/components/AddUserForm.svelte";
import DashboardHeader from "#lib/components/DashboardHeader.svelte";
import PaginationControls from "#lib/components/PaginationControls.svelte";
import Skeleton from "#lib/components/Skeleton.svelte";
import SkeletonList from "#lib/components/SkeletonList.svelte";
import UserCard from "#lib/components/UserCard.svelte";
import { createDelayedLoading } from "#lib/delayedLoading.svelte.js";
import {
	createUser as createUserAction,
	deleteUser as deleteUserAction,
	updateUser as updateUserAction,
} from "#lib/remote/admin.remote.js";
import { listPersons, searchUsers as searchUsersQuery } from "#lib/remote/data.remote.js";
import { loadQuery } from "#lib/remote/load-query.js";
import type { User } from "#lib/types.js";
import { getTotalPages, PAGINATION_SIZE } from "#lib/utils.js";

let { data } = $props();
const initial = untrack(() => data.initialUsers);

// State Management
let users: User[] = $state(initial.results);
let searchTerm = $state("");
const loading = createDelayedLoading();
let isSearching = $state(false);
let searchTimeout: ReturnType<typeof setTimeout> | null = null;

// Pagination State
let currentPage = $state(1);
let totalPages = $state(getTotalPages(initial.count));
let hasNext = $state(Boolean(initial.next));
let hasPrevious = $state(Boolean(initial.previous));
let totalCount = $state(initial.count);

const loadUsers = async (page = 1) => {
	loading.start();
	try {
		const response = await loadQuery(listPersons(page));
		users = response.results;
		currentPage = page;
		totalCount = response.count;
		hasNext = Boolean(response.next);
		hasPrevious = Boolean(response.previous);
		totalPages = getTotalPages(totalCount);
	} catch (error) {
		console.error("Failed to load users:", error);
		users = [];
	} finally {
		loading.stop();
		isSearching = false;
	}
};

const performSearch = async (query: string) => {
	isSearching = true;
	loading.start();
	try {
		users = await loadQuery(searchUsersQuery(query));
		// Reset pagination for search results
		currentPage = 1;
		totalPages = 1;
		hasNext = false;
		hasPrevious = false;
		totalCount = users.length;
	} catch (error) {
		console.error("Search failed:", error);
		users = [];
	} finally {
		loading.stop();
	}
};

let searchInitialised = false;
$effect(() => {
	const query = searchTerm.trim();
	if (!searchInitialised) {
		searchInitialised = true;
		return;
	}

	if (searchTimeout) {
		clearTimeout(searchTimeout);
	}

	if (!query) {
		if (isSearching) {
			void loadUsers(1);
		}
		return;
	}

	searchTimeout = setTimeout(() => {
		void performSearch(query);
	}, 300); // 300ms debounce
});

// Event Handlers
const handleAddUser = async (name: string, studentStatus: string) => {
	try {
		await createUserAction({ name, student_designator: studentStatus });
		await (searchTerm ? performSearch(searchTerm) : loadUsers(currentPage));
	} catch (error) {
		console.error("Failed to create user:", error);
		alert("Failed to create user");
	}
};

const handleSaveUser = async (userId: number, name: string, studentStatus: string) => {
	try {
		await updateUserAction({ id: userId, name, student_designator: studentStatus });
		users = users.map((u) => (u.id === userId ? { ...u, name, student_designator: studentStatus } : u));
	} catch (error) {
		console.error("Failed to update user:", error);
		alert("Failed to update user");
	}
};

const handleDeleteUser = async (userId: number) => {
	if (confirm("Are you sure you want to delete this user?")) {
		try {
			await deleteUserAction(userId);
			const willBeEmpty = users.length === 1;
			if (willBeEmpty && currentPage > 1 && !isSearching) {
				await loadUsers(currentPage - 1);
			} else {
				users = users.filter((u) => u.id !== userId);
				totalCount--;
			}
		} catch (error) {
			console.error("Failed to delete user:", error);
			alert("Failed to delete user");
		}
	}
};
</script>

<div class="min-h-screen py-8">
	<div class="mx-auto max-w-4xl px-4">
		<div class="mb-6">
			<DashboardHeader title="User Management" showBack />
		</div>

		<AddUserForm onAddUser={handleAddUser} />

		<!-- Search Bar Toolbar -->
		<div class="my-6 border border-border bg-surface p-4 sm:p-5">
			<label for="search-users" class="block text-xs font-semibold tracking-wider text-secondary uppercase">
				Search by Name
			</label>
			<input
				id="search-users"
				placeholder="Type to search users..."
				bind:value={searchTerm}
				class="mt-2 block w-full max-w-md rounded-sm border border-border-strong bg-surface px-3 py-1.5 text-sm text-main placeholder:text-muted focus:border-uoft-blue focus:ring-1 focus:ring-uoft-blue focus:outline-none dark:focus:border-blue-400 dark:focus:ring-blue-400"
			/>
		</div>

		{#if loading.visible}
			<div aria-hidden="true">
				<div class="mb-3 flex items-center border-b border-border pb-2">
					<Skeleton class="h-3 w-28" />
				</div>
				<SkeletonList count={5} actions={2} />
			</div>
		{:else if users.length > 0}
			<div class="space-y-3">
				<div class="flex items-center justify-between border-b border-border pb-2">
					<span class="text-xs font-semibold tracking-wider text-secondary uppercase">
						{isSearching ? `Search Results (${totalCount})` : `All Users (${totalCount} total)`}
					</span>
				</div>

				<div class="space-y-3">
					{#each users as user (user.id)}
						<UserCard {user} ondelete={handleDeleteUser} onsave={handleSaveUser} />
					{/each}
				</div>

				{#if !isSearching && totalPages > 1}
					<div class="mt-6 border border-border bg-surface p-4">
						<PaginationControls
							{currentPage}
							{totalPages}
							{totalCount}
							itemsPerPage={PAGINATION_SIZE}
							{hasNext}
							{hasPrevious}
							onPageChange={loadUsers}
							onNext={() => loadUsers(currentPage + 1)}
							onPrevious={() => loadUsers(currentPage - 1)}
						/>
					</div>
				{/if}
			</div>
		{:else if searchTerm.trim()}
			<div class="border border-border bg-surface p-12 text-center text-xs text-secondary">
				No users found matching "{searchTerm}"
			</div>
		{:else}
			<div class="border border-border bg-surface p-12 text-center text-xs text-secondary">No users found</div>
		{/if}
	</div>
</div>
