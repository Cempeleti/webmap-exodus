<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { liquidSheen } from '$lib/liquidSheen';

	interface Props {
		options: Record<string, string>;
		selected: string[];
		placeholder?: string;
	}

	let { options, selected = $bindable([]), placeholder = 'Любая' }: Props = $props();

	let isOpen = $state(false);
	let container: HTMLElement;

	function toggleDropdown() {
		isOpen = !isOpen;
	}

	function handleOptionClick(value: string) {
		if (selected.includes(value)) {
			selected = selected.filter((v) => v !== value);
		} else {
			selected = [...selected, value];
		}
	}

	function clearAll() {
		selected = [];
	}

	function handleClickOutside(event: MouseEvent) {
		if (container && !container.contains(event.target as Node)) {
			isOpen = false;
		}
	}

	onMount(() => {
		document.addEventListener('click', handleClickOutside);
		return () => {
			document.removeEventListener('click', handleClickOutside);
		};
	});

	const displayText = $derived.by(() => {
		if (selected.length === 0) return placeholder;
		if (selected.length <= 2) {
			return selected.map((v) => options[v]).join(', ');
		}
		return `Выбрано: ${selected.length}`;
	});
</script>

<div class="multi-select-wrap" class:is-open={isOpen} bind:this={container}>
	<button
		type="button"
		class="ms-trigger"
		class:open={isOpen}
		class:has-value={selected.length > 0}
		onclick={toggleDropdown}
		aria-expanded={isOpen}
		aria-haspopup="listbox"
		use:liquidSheen
	>
		<span class="ms-value truncate">{displayText}</span>
		<div class="ms-controls">
			{#if selected.length > 0}
				<span
					role="button"
					tabindex="0"
					class="ms-clear"
					onclick={(e) => {
						e.stopPropagation();
						clearAll();
					}}
					onkeydown={(e) => e.key === 'Enter' && (e.stopPropagation(), clearAll())}
					aria-label="Очистить"
				>
					<svg
						width="10"
						height="10"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
					>
						<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
					</svg>
				</span>
				<div class="ms-divider" aria-hidden="true"></div>
			{/if}
			<svg
				class="ms-chevron"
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
		</div>
	</button>

	{#if isOpen}
		<div
			role="listbox"
			aria-multiselectable="true"
			aria-label="Выбор категорий"
			class="ms-dropdown"
			transition:fly={{ y: -6, duration: 150 }}
		>
			{#each Object.entries(options) as [value, label] (value)}
				<button
					type="button"
					role="option"
					aria-selected={selected.includes(value)}
					class="ms-option"
					class:selected={selected.includes(value)}
					onclick={() => handleOptionClick(value)}
				>
					<div class="ms-checkbox" aria-hidden="true">
						{#if selected.includes(value)}
							<svg
								width="10"
								height="10"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="3"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<polyline points="20 6 9 17 4 12" />
							</svg>
						{/if}
					</div>
					<span class="ms-label">{label}</span>
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.multi-select-wrap {
		position: relative;
		width: 100%;
		z-index: 10;
	}
	.multi-select-wrap.is-open {
		z-index: 260;
	}

	.ms-trigger {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding: 8px 12px;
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
		border-radius: var(--radius);
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: 0.875rem;
		cursor: pointer;
		outline: none;
		gap: 6px;
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.26),
			inset 0 -1px 2px rgba(2, 10, 30, 0.45);
		transition:
			border-color 0.2s var(--ease-liquid),
			box-shadow 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid);
		min-height: 38px;
	}
	.ms-trigger:hover {
		border-color: rgba(186, 230, 253, 0.44);
	}
	.ms-trigger.open,
	.ms-trigger:focus-visible {
		border-color: rgba(125, 211, 252, 0.78);
		box-shadow:
			0 0 0 3px rgba(56, 189, 248, 0.2),
			inset 0 1px 1px rgba(224, 242, 254, 0.36);
	}
	.ms-trigger.has-value {
		color: #ffffff;
		border-color: rgba(125, 211, 252, 0.45);
	}

	.ms-value {
		flex: 1;
		text-align: left;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ms-controls {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}

	.ms-clear {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		color: var(--text-dim);
		transition:
			color 0.2s,
			background 0.2s;
		cursor: pointer;
	}
	.ms-clear:hover {
		color: var(--text);
		background: rgba(255, 255, 255, 0.1);
	}

	.ms-divider {
		width: 1px;
		height: 12px;
		background: var(--border);
	}

	.ms-chevron {
		color: var(--text-dim);
		transition:
			transform 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid);
	}
	.ms-chevron.rotated {
		transform: rotate(180deg);
	}
	.ms-trigger.open .ms-chevron {
		color: var(--accent);
	}

	/* Dropdown: Translucent Sapphire Liquid Glass */
	.ms-dropdown {
		position: absolute;
		top: calc(100% + 7px);
		left: 0;
		right: 0;
		z-index: 280;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.14) 0%, rgba(56, 189, 248, 0.03) 32%, transparent 64%),
			linear-gradient(180deg, rgba(10, 32, 82, 0.66) 0%, rgba(6, 18, 48, 0.78) 100%);
		backdrop-filter: blur(26px) saturate(215%) brightness(1.12);
		-webkit-backdrop-filter: blur(26px) saturate(215%) brightness(1.12);
		border: 1px solid rgba(147, 213, 255, 0.28);
		border-radius: 18px;
		box-shadow:
			0 26px 56px -14px rgba(2, 10, 32, 0.92),
			0 0 28px -10px rgba(56, 189, 248, 0.28),
			inset 0 1px 1px rgba(224, 242, 254, 0.36);
		max-height: 240px;
		overflow-y: auto;
		padding: 6px;
		scrollbar-width: thin;
		scrollbar-color: rgba(125, 211, 252, 0.3) transparent;
	}

	.ms-dropdown::before {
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

	.ms-option {
		position: relative;
		display: flex;
		align-items: center;
		gap: 9px;
		width: 100%;
		padding: 8px 10px;
		border-radius: 11px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: 0.83rem;
		cursor: pointer;
		transition:
			background 0.15s var(--ease-liquid),
			color 0.15s var(--ease-liquid),
			border-color 0.15s var(--ease-liquid);
		text-align: left;
		outline: none;
	}
	.ms-option:hover {
		background: rgba(56, 189, 248, 0.14);
		color: #ffffff;
	}
	.ms-option.selected {
		color: #ffffff;
		font-weight: 500;
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.28) 0%, rgba(37, 99, 235, 0.22) 100%);
		border-color: rgba(186, 230, 253, 0.34);
	}

	.ms-checkbox {
		width: 17px;
		height: 17px;
		flex-shrink: 0;
		border: 1px solid rgba(147, 213, 255, 0.32);
		border-radius: 6px;
		background: rgba(9, 28, 72, 0.55);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.2);
		display: flex;
		align-items: center;
		justify-content: center;
		transition:
			border-color 0.15s,
			background 0.15s,
			box-shadow 0.15s;
	}
	.ms-option.selected .ms-checkbox {
		border-color: rgba(224, 242, 254, 0.65);
		background: linear-gradient(180deg, #38bdf8 0%, #2563eb 100%);
		color: #ffffff;
		box-shadow:
			0 4px 10px -2px rgba(56, 189, 248, 0.5),
			inset 0 1px 1px rgba(255, 255, 255, 0.55);
	}

	.ms-label {
		line-height: 1.2;
	}
</style>
