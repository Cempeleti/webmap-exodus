/**
 * Svelte action tracking cursor coordinates into CSS variables (--gx, --gy)
 * directly on the host element without triggering component re-renders.
 */
export function liquidSheen(node: HTMLElement) {
	const onMove = (e: PointerEvent) => {
		const rect = node.getBoundingClientRect();
		node.style.setProperty('--gx', `${e.clientX - rect.left}px`);
		node.style.setProperty('--gy', `${e.clientY - rect.top}px`);
	};

	const onLeave = () => {
		node.style.setProperty('--gx', '-999px');
		node.style.setProperty('--gy', '-999px');
	};

	node.addEventListener('pointermove', onMove, { passive: true });
	node.addEventListener('pointerleave', onLeave, { passive: true });

	return {
		destroy() {
			node.removeEventListener('pointermove', onMove);
			node.removeEventListener('pointerleave', onLeave);
		}
	};
}
