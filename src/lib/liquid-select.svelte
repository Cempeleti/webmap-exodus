<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { liquidSheen } from '$lib/liquidSheen';

	export interface LiquidSelectOption {
		value: string;
		label: string;
	}

	interface Props {
		id?: string;
		value: string;
		options: LiquidSelectOption[];
		placeholder?: string;
		variant?: 'field' | 'pill';
		align?: 'left' | 'right';
		ariaLabel?: string;
		className?: string;
	}

	let {
		id,
		value = $bindable(''),
		options,
		placeholder = 'Выбрать',
		variant = 'field',
		align = 'left',
		ariaLabel,
		className = ''
	}: Props = $props();

	let isOpen = $state(false);
	let container: HTMLElement;
	let highlightedIndex = $state(0);

	const selectedOption = $derived(options.find((o) => o.value === value));
	const displayText = $derived(selectedOption ? selectedOption.label : placeholder);
	const isFiltered = $derived(value !== '' && options.some((o) => o.value === '' && o.value !== value));

	function toggleOpen() {
		isOpen = !isOpen;
		if (isOpen) {
			const idx = options.findIndex((o) => o.value === value);
			highlightedIndex = idx >= 0 ? idx : 0;
		}
	}

	function selectOption(nextValue: string) {
		value = nextValue;
		isOpen = false;
	}

	function handleClickOutside(event: MouseEvent) {
		if (container && !container.contains(event.target as Node)) {
			isOpen = false;
		}
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (!isOpen) {
			if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				toggleOpen();
			}
			return;
		}

		if (e.key === 'Escape') {
			e.preventDefault();
			isOpen = false;
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			highlightedIndex = options.length ? (highlightedIndex + 1) % options.length : 0;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			highlightedIndex = options.length
				? (highlightedIndex - 1 + options.length) % options.length
				: 0;
		} else if (e.key === 'Enter' && options[highlightedIndex]) {
			e.preventDefault();
			selectOption(options[highlightedIndex].value);
		}
	}

	onMount(() => {
		document.addEventListener('click', handleClickOutside);
		return () => {
			document.removeEventListener('click', handleClickOutside);
		};
	});
</script>

<div class="ls-wrap {className}" class:is-open={isOpen} bind:this={container}>
	<button
		{id}
		type="button"
		class="ls-trigger ls-{variant}"
		class:open={isOpen}
		class:active-val={isFiltered}
		onclick={toggleOpen}
		onkeydown={handleKeyDown}
		aria-expanded={isOpen}
		aria-haspopup="listbox"
		aria-label={ariaLabel}
		use:liquidSheen
	>
		<span class="ls-label-group">
			{#if isFiltered}
				<span class="ls-active-dot" aria-hidden="true"></span>
			{/if}
			<span class="ls-value">{displayText}</span>
		</span>
		<svg
			class="ls-chevron"
			class:rotated={isOpen}
			width="14"
			height="14"
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
			aria-hidden="true"
		>
			<polyline
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="2"
				points="6 9 12 15 18 9"
			/>
		</svg>
	</button>

	{#if isOpen}
		<div
			role="listbox"
			aria-label={ariaLabel ?? placeholder}
			class="ls-dropdown ls-align-{align}"
			transition:fly={{ y: -6, duration: 150 }}
		>
			{#each options as opt, i (opt.value)}
				{@const selected = opt.value === value}
				<button
					type="button"
					role="option"
					aria-selected={selected}
					class="ls-option"
					class:selected
					class:highlighted={i === highlightedIndex}
					onmouseenter={() => (highlightedIndex = i)}
					onclick={() => selectOption(opt.value)}
				>
					<span class="ls-opt-label">{opt.label}</span>
					{#if selected}
						<svg
							class="ls-check"
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.4"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<polyline points="20 6 9 17 4 12" />
						</svg>
					{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.ls-wrap {
		position: relative;
		width: 100%;
		z-index: 10;
	}
	.ls-wrap.is-open {
		z-index: 260;
	}

	/* Trigger — Sapphire Liquid Glass */
	.ls-trigger {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		color: var(--text);
		font-family: var(--font-body);
		cursor: pointer;
		outline: none;
		background:
			radial-gradient(
				180px circle at var(--gx, -999px) var(--gy, -999px),
				rgba(125, 211, 252, 0.22) 0%,
				rgba(56, 189, 248, 0.06) 46%,
				transparent 75%
			),
			linear-gradient(180deg, rgba(186, 230, 253, 0.12) 0%, transparent 48%),
			rgba(9, 28, 72, 0.44);
		border: 1px solid rgba(147, 213, 255, 0.22);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.26),
			inset 0 -1px 2px rgba(2, 10, 30, 0.45);
		transition:
			border-color 0.2s var(--ease-liquid),
			box-shadow 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid),
			transform 0.14s var(--ease-liquid);
	}

	.ls-field {
		padding: 8px 12px;
		border-radius: var(--radius);
		font-size: 0.875rem;
		min-height: 38px;
	}

	.ls-pill {
		padding: 7px 14px;
		border-radius: 9999px;
		font-size: 0.82rem;
		min-height: 36px;
		backdrop-filter: blur(16px) saturate(190%);
		-webkit-backdrop-filter: blur(16px) saturate(190%);
	}

	.ls-trigger:hover {
		border-color: rgba(186, 230, 253, 0.44);
		background:
			radial-gradient(
				180px circle at var(--gx, -999px) var(--gy, -999px),
				rgba(125, 211, 252, 0.26) 0%,
				rgba(56, 189, 248, 0.09) 46%,
				transparent 75%
			),
			linear-gradient(180deg, rgba(186, 230, 253, 0.16) 0%, transparent 48%),
			rgba(14, 42, 102, 0.54);
	}

	.ls-trigger:active {
		transform: scale(0.99);
	}

	.ls-trigger.open,
	.ls-trigger:focus-visible {
		border-color: rgba(125, 211, 252, 0.78);
		box-shadow:
			0 0 0 3px rgba(56, 189, 248, 0.2),
			inset 0 1px 1px rgba(224, 242, 254, 0.36);
	}

	.ls-trigger.active-val {
		border-color: rgba(125, 211, 252, 0.45);
		color: #ffffff;
	}

	.ls-label-group {
		display: flex;
		align-items: center;
		gap: 7px;
		min-width: 0;
		flex: 1;
	}

	.ls-active-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: #38bdf8;
		box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
		flex-shrink: 0;
	}

	.ls-value {
		text-align: left;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ls-chevron {
		color: var(--text-muted);
		flex-shrink: 0;
		transition:
			transform 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid);
	}
	.ls-chevron.rotated {
		transform: rotate(180deg);
		color: #7dd3fc;
	}

	/* Floating Popover — Translucent Sapphire Liquid Glass */
	.ls-dropdown {
		position: absolute;
		top: calc(100% + 7px);
		min-width: 100%;
		width: max-content;
		max-width: min(300px, 88vw);
		z-index: 280;
		padding: 6px;
		border-radius: 18px;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.14) 0%, rgba(56, 189, 248, 0.03) 32%, transparent 64%),
			linear-gradient(180deg, rgba(10, 32, 82, 0.66) 0%, rgba(6, 18, 48, 0.78) 100%);
		backdrop-filter: blur(26px) saturate(215%) brightness(1.12);
		-webkit-backdrop-filter: blur(26px) saturate(215%) brightness(1.12);
		border: 1px solid rgba(147, 213, 255, 0.28);
		box-shadow:
			0 26px 56px -14px rgba(2, 10, 32, 0.92),
			0 0 28px -10px rgba(56, 189, 248, 0.28),
			inset 0 1px 1px rgba(224, 242, 254, 0.36);
		max-height: 256px;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(125, 211, 252, 0.3) transparent;
	}

	/* 135-deg Icy-Blue Fresnel border on dropdown */
	.ls-dropdown::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 1px;
		background: linear-gradient(
			135deg,
			rgba(224, 242, 254, 0.56) 0%,
			rgba(125, 211, 252, 0.18) 28%,
			rgba(56, 189, 248, 0.04) 58%,
			rgba(186, 230, 253, 0.4) 100%
		);
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		-webkit-mask-composite: xor;
		mask-composite: exclude;
		pointer-events: none;
	}

	.ls-align-left {
		left: 0;
	}
	.ls-align-right {
		right: 0;
	}

	.ls-option {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		width: 100%;
		padding: 8px 11px;
		border-radius: 11px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: 0.83rem;
		text-align: left;
		cursor: pointer;
		outline: none;
		transition:
			background 0.14s var(--ease-liquid),
			color 0.14s var(--ease-liquid),
			border-color 0.14s var(--ease-liquid);
	}

	.ls-option:hover,
	.ls-option.highlighted {
		background: rgba(56, 189, 248, 0.14);
		color: #ffffff;
	}

	.ls-option.selected {
		color: #ffffff;
		font-weight: 500;
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.3) 0%, rgba(37, 99, 235, 0.26) 100%);
		border-color: rgba(186, 230, 253, 0.38);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.3);
	}

	.ls-opt-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ls-check {
		color: #bae6fd;
		flex-shrink: 0;
	}

	@media (prefers-reduced-transparency: reduce) {
		.ls-dropdown,
		.ls-pill {
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
			background: #071430;
		}
	}
</style>
