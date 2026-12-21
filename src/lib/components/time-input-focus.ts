export const focusAdjacentTimeInput = (target: EventTarget | null, offset: -1 | 1): void => {
	if (!(target instanceof HTMLElement)) {
		return;
	}
	const inputs = [...document.querySelectorAll<HTMLElement>(".time-input")];
	const currentIndex = inputs.indexOf(target);
	if (currentIndex === -1) {
		return;
	}
	inputs[currentIndex + offset]?.focus();
};
