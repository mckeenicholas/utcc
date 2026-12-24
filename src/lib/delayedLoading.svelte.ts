// Only reveal loading UI if a request is still pending after a short delay.
// The request itself starts immediately; this just suppresses skeleton flashes
// For fast responses while still showing feedback for slow ones.
export const createDelayedLoading = (delay = 200) => {
	let pending = 0;
	let visible = $state(false);
	let timer: ReturnType<typeof setTimeout> | null = null;

	const clearTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};

	const start = () => {
		pending += 1;
		if (timer === null && !visible) {
			timer = setTimeout(() => {
				timer = null;
				if (pending > 0) {
					visible = true;
				}
			}, delay);
		}
	};

	const stop = () => {
		pending = Math.max(0, pending - 1);
		if (pending === 0) {
			clearTimer();
			visible = false;
		}
	};

	const reset = () => {
		pending = 0;
		clearTimer();
		visible = false;
	};

	return {
		get visible() {
			return visible;
		},
		start,
		stop,
		reset,
	};
};
