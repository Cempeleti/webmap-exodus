<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, scale as svelteScale } from 'svelte/transition';

	let { src, alt, onClose } = $props();

	let zoom = $state(1);
	let offsetX = $state(0);
	let offsetY = $state(0);
	let isDragging = $state(false);
	let startX = $state(0);
	let startY = $state(0);

	const zoomIn = () => (zoom = Math.min(zoom + 0.25, 5));
	const zoomOut = () => (zoom = Math.max(zoom - 0.25, 0.5));
	const resetZoom = () => {
		zoom = 1;
		offsetX = 0;
		offsetY = 0;
	};

	const onMouseDown = (e: MouseEvent) => {
		e.preventDefault();
		isDragging = true;
		startX = e.clientX - offsetX;
		startY = e.clientY - offsetY;
	};

	const onMouseMove = (e: MouseEvent) => {
		if (!isDragging) return;
		offsetX = e.clientX - startX;
		offsetY = e.clientY - startY;
	};

	const onMouseUp = () => {
		isDragging = false;
	};

	const onWheel = (e: WheelEvent) => {
		e.preventDefault();
		const delta = e.deltaY;
		const zoomStep = 0.1 * zoom;
		if (delta < 0) {
			zoom = Math.min(zoom + zoomStep, 5);
		} else {
			zoom = Math.max(zoom - zoomStep, 0.5);
		}
	};

	const handleKeydown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') {
			onClose();
		}
	};

	onMount(() => {
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		window.addEventListener('keydown', handleKeydown);
		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', onMouseUp);
		return () => {
			document.body.style.overflow = prevOverflow;
			window.removeEventListener('keydown', handleKeydown);
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('mouseup', onMouseUp);
		};
	});
</script>

<div
	role="dialog"
	aria-modal="true"
	aria-label="Просмотр изображения"
	tabindex="-1"
	class="fixed inset-0 z-120 flex items-center justify-center overflow-hidden bg-[#030A1D]/82 backdrop-blur-2xl transition-opacity"
	transition:fade={{ duration: 200 }}
	onclick={(e) => {
		if (e.target === e.currentTarget) onClose();
	}}
	onkeydown={(e) => {
		if (e.key === 'Escape') onClose();
	}}
>
	<!-- Close Pill -->
	<button
		type="button"
		class="liquid-glass-pill fixed top-5 right-5 z-130 flex h-11 w-11 items-center justify-center text-[#CBD5E1] transition-all duration-200 hover:scale-105 hover:text-white active:scale-95 cursor-pointer"
		onclick={onClose}
		aria-label="Закрыть просмотр"
	>
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="20"
			height="20"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<line x1="18" y1="6" x2="6" y2="18"></line>
			<line x1="6" y1="6" x2="18" y2="18"></line>
		</svg>
	</button>

	<!-- Zoom Controls Pill Dock -->
	<div
		class="liquid-glass-pill fixed bottom-7 left-1/2 z-130 flex -translate-x-1/2 items-center gap-1.5 p-1.5"
	>
		<button
			type="button"
			class="flex h-9 w-9 items-center justify-center rounded-full text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
			onclick={zoomOut}
			aria-label="Уменьшить масштаб"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<circle cx="11" cy="11" r="8"></circle>
				<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
				<line x1="8" y1="11" x2="14" y2="11"></line>
			</svg>
		</button>

		<div class="mx-0.5 h-5 w-px bg-white/10"></div>

		<button
			type="button"
			class="min-w-[76px] cursor-pointer rounded-full px-3.5 py-1.5 text-center font-mono text-xs font-semibold text-white tabular-nums transition-colors hover:bg-white/10"
			onclick={resetZoom}
			title="Сбросить масштаб"
		>
			{Math.round(zoom * 100)}%
		</button>

		<div class="mx-0.5 h-5 w-px bg-white/10"></div>

		<button
			type="button"
			class="flex h-9 w-9 items-center justify-center rounded-full text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
			onclick={zoomIn}
			aria-label="Увеличить масштаб"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<circle cx="11" cy="11" r="8"></circle>
				<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
				<line x1="11" y1="8" x2="11" y2="14"></line>
				<line x1="8" y1="11" x2="14" y2="11"></line>
			</svg>
		</button>
	</div>

	<!-- Image Container -->
	<div
		role="presentation"
		class="flex h-full w-full items-center justify-center p-10 select-none"
		onmousedown={onMouseDown}
		onwheel={onWheel}
	>
		<div class="relative flex min-h-full min-w-full items-center justify-center">
			<img
				{src}
				{alt}
				draggable="false"
				class="max-w-none drop-shadow-[0_24px_60px_rgba(0,0,0,0.85)] transition-transform duration-150 ease-out"
				class:cursor-grabbing={isDragging}
				class:cursor-grab={!isDragging}
				style="transform: translate({offsetX}px, {offsetY}px) scale({zoom});"
				transition:svelteScale={{ duration: 300, start: 0.9, opacity: 0 }}
			/>
		</div>
	</div>
</div>

<style>
	img {
		-webkit-user-drag: none;
	}
</style>
