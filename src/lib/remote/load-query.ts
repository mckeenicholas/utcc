interface RefreshableQuery<T> {
	refresh: () => Promise<void>;
	readonly current?: T;
}

// Force a fresh server read instead of relying on SvelteKit's per-argument query cache.
export const loadQuery = async <T>(resource: RefreshableQuery<T>): Promise<T> => {
	await resource.refresh();
	return resource.current as T;
};
