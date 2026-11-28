<script lang="ts">
	import { liquidSheen } from '$lib/liquidSheen';
	import Button from './button.svelte';
	import LiquidSelect, { type LiquidSelectOption } from './liquid-select.svelte';
	import MultiSelect from './multi-select.svelte';
	import type {
		ShuttleClass,
		ShuttleEngine,
		ShuttleFilters,
		ShuttleGroup,
		ShuttleHullClass,
		ShuttleSize
	} from '$lib';

	interface Props {
		className?: string;
		filters: ShuttleFilters;
		shipyardOptions: Record<ShuttleGroup, string>;
		hullOptions: Record<ShuttleHullClass, string>;
		classOptions: Record<ShuttleClass, string>;
		engineOptions: Record<ShuttleEngine, string>;
		sizeOptions: Record<ShuttleSize, string>;
		onReset: () => void;
	}

	let {
		className = '',
		filters = $bindable(),
		shipyardOptions,
		hullOptions,
		classOptions,
		engineOptions,
		sizeOptions,
		onReset
	}: Props = $props();

	const hasActiveFilters = $derived(
		filters.name !== '' ||
			filters.group !== '' ||
			filters.hullClass !== '' ||
			filters.shuttleClass.length > 0 ||
			filters.engine !== '' ||
			filters.size !== '' ||
			filters.onlyForSale ||
			filters.onlyVoucher
	);

	function toOptions(record: Record<string, string>, emptyLabel: string): LiquidSelectOption[] {
		return [
			{ value: '', label: emptyLabel },
			...Object.entries(record).map(([value, label]) => ({ value, label }))
		];
	}

	const shipyardItems = $derived(toOptions(shipyardOptions, 'Любая'));
	const sizeItems = $derived(toOptions(sizeOptions, 'Любой'));
	const hullItems = $derived(toOptions(hullOptions, 'Все классы'));
	const engineItems = $derived(toOptions(engineOptions, 'Любой'));
</script>

<aside
	class="filter-shell liquid-glass-outer {className}"
	aria-label="Панель поиска"
	use:liquidSheen
>
	<div class="filter-panel liquid-glass-inner">
		<!-- Header -->
		<div class="filter-header">
			<span class="filter-title">
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
				</svg>
				Фильтры
			</span>
			{#if hasActiveFilters}
				<button class="filter-reset-mini" onclick={onReset} aria-label="Сбросить все фильтры">
					Сбросить
				</button>
			{/if}
		</div>

		<!-- Fields -->
		<div class="filter-fields">
			<!-- Name search -->
			<div class="filter-group">
				<label class="filter-label" for="filter-name">Название</label>
				<div class="input-wrap">
					<svg
						class="input-icon"
						width="13"
						height="13"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
					<input
						type="text"
						id="filter-name"
						name="name"
						placeholder="Поиск по шаттлам..."
						bind:value={filters.name}
						autocomplete="off"
					/>
				</div>
			</div>

			<!-- Shipyard -->
			<div class="filter-group">
				<label class="filter-label" for="filter-shipyard">Верфь</label>
				<LiquidSelect
					id="filter-shipyard"
					ariaLabel="Верфь"
					options={shipyardItems}
					bind:value={filters.group}
					placeholder="Любая"
				/>
			</div>

			<!-- Size -->
			<div class="filter-group">
				<label class="filter-label" for="filter-size">Размер</label>
				<LiquidSelect
					id="filter-size"
					ariaLabel="Размер"
					options={sizeItems}
					bind:value={filters.size}
					placeholder="Любой"
				/>
			</div>

			<!-- Hull Class -->
			<div class="filter-group">
				<label class="filter-label" for="filter-hull">Класс корабля</label>
				<LiquidSelect
					id="filter-hull"
					ariaLabel="Класс корабля"
					options={hullItems}
					bind:value={filters.hullClass}
					placeholder="Все классы"
				/>
			</div>

			<!-- Class -->
			<div class="filter-group">
				<label class="filter-label" for="filter-class">Специализация / Роль</label>
				<MultiSelect
					bind:selected={filters.shuttleClass}
					options={classOptions}
					placeholder="Любая"
				/>
			</div>

			<!-- Engine -->
			<div class="filter-group">
				<label class="filter-label" for="filter-engine">Двигатель</label>
				<LiquidSelect
					id="filter-engine"
					ariaLabel="Двигатель"
					options={engineItems}
					bind:value={filters.engine}
					placeholder="Любой"
				/>
			</div>

			<!-- Liquid Glass Toggle Switches -->
			<div class="filter-toggles">
				<label class="liquid-toggle-row" class:checked={filters.onlyForSale}>
					<input
						type="checkbox"
						class="liquid-toggle-input"
						bind:checked={filters.onlyForSale}
					/>
					<span class="liquid-toggle-label">Только в продаже</span>
					<span class="liquid-switch-track" aria-hidden="true">
						<span class="liquid-switch-thumb"></span>
					</span>
				</label>

				<label class="liquid-toggle-row" class:checked={filters.onlyVoucher}>
					<input
						type="checkbox"
						class="liquid-toggle-input"
						bind:checked={filters.onlyVoucher}
					/>
					<span class="liquid-toggle-label">
						<svg
							width="13"
							height="13"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
							class="text-amber-400"
							aria-hidden="true"
						>
							<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
							<path d="M13 5v2" />
							<path d="M13 17v2" />
							<path d="M13 11v2" />
						</svg>
						Только ваучерные
					</span>
					<span class="liquid-switch-track" aria-hidden="true">
						<span class="liquid-switch-thumb"></span>
					</span>
				</label>
			</div>
		</div>

		<!-- Full reset button -->
		<div class="filter-footer">
			<Button text="Сбросить фильтры" variant="ghost" className="w-full" onClick={onReset} />
		</div>
	</div>
</aside>

<style>
	.filter-shell {
		min-width: 248px;
		backdrop-filter: blur(24px) saturate(195%);
		-webkit-backdrop-filter: blur(24px) saturate(195%);
	}

	.filter-panel {
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 15px;
	}

	/* Header */
	.filter-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 12px;
		border-bottom: 1px solid rgba(147, 213, 255, 0.15);
	}

	.filter-title {
		display: flex;
		align-items: center;
		gap: 7px;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.92rem;
		letter-spacing: -0.01em;
		color: var(--text);
	}

	.filter-title svg {
		color: var(--accent);
	}

	.filter-reset-mini {
		font-family: var(--font-mono);
		font-size: 0.65rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #bae6fd;
		background: rgba(56, 189, 248, 0.12);
		border: 1px solid rgba(147, 213, 255, 0.25);
		cursor: pointer;
		padding: 3px 9px;
		border-radius: 9999px;
		transition:
			color 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid);
		outline: none;
	}
	.filter-reset-mini:hover {
		color: #ffffff;
		background: rgba(56, 189, 248, 0.24);
		border-color: rgba(186, 230, 253, 0.5);
	}

	/* Fields */
	.filter-fields {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.filter-group {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}

	.filter-label {
		font-family: var(--font-mono);
		font-size: 0.66rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-dim);
	}

	/* Input wrapper with icon */
	.input-wrap {
		position: relative;
	}
	.input-icon {
		position: absolute;
		left: 11px;
		top: 50%;
		transform: translateY(-50%);
		color: var(--text-dim);
		pointer-events: none;
	}
	.input-wrap input {
		padding-left: 32px;
	}

	/* Footer */
	.filter-footer {
		padding-top: 8px;
		border-top: 1px solid rgba(147, 213, 255, 0.15);
	}

	/* Sapphire Liquid Glass Toggle Switches */
	.filter-toggles {
		display: flex;
		flex-direction: column;
		gap: 7px;
		padding-top: 2px;
	}

	.liquid-toggle-row {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 8px 11px;
		border-radius: 13px;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.08) 0%, transparent 52%),
			rgba(9, 28, 72, 0.36);
		border: 1px solid rgba(147, 213, 255, 0.17);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.16);
		cursor: pointer;
		user-select: none;
		transition:
			background 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid),
			transform 0.14s var(--ease-liquid);
	}

	.liquid-toggle-row:hover {
		border-color: rgba(147, 213, 255, 0.34);
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.12) 0%, transparent 55%),
			rgba(14, 42, 102, 0.46);
	}

	.liquid-toggle-row:active {
		transform: scale(0.988);
	}

	.liquid-toggle-row.checked {
		border-color: rgba(125, 211, 252, 0.46);
		background:
			linear-gradient(180deg, rgba(56, 189, 248, 0.18) 0%, rgba(37, 99, 235, 0.14) 100%);
		box-shadow: inset 0 1px 1px rgba(224, 242, 254, 0.28);
	}

	.liquid-toggle-input {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}

	.liquid-toggle-label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-body);
		font-size: 0.82rem;
		font-weight: 500;
		color: var(--text-muted);
		transition: color 0.15s var(--ease-liquid);
	}
	.liquid-toggle-row.checked .liquid-toggle-label {
		color: #ffffff;
	}

	.liquid-switch-track {
		position: relative;
		width: 40px;
		height: 22px;
		flex-shrink: 0;
		border-radius: 9999px;
		background: rgba(5, 16, 42, 0.65);
		border: 1px solid rgba(147, 213, 255, 0.24);
		box-shadow:
			inset 0 1px 3px rgba(2, 8, 26, 0.65),
			inset 0 -1px 0 rgba(224, 242, 254, 0.12);
		transition:
			background 0.22s var(--ease-liquid),
			border-color 0.22s var(--ease-liquid),
			box-shadow 0.22s var(--ease-liquid);
	}

	.liquid-toggle-input:focus-visible + .liquid-toggle-label + .liquid-switch-track {
		outline: 2px solid rgba(125, 211, 252, 0.9);
		outline-offset: 2px;
	}

	.liquid-toggle-row.checked .liquid-switch-track {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
		border-color: rgba(224, 242, 254, 0.58);
		box-shadow:
			0 0 14px -2px rgba(56, 189, 248, 0.65),
			inset 0 1px 1px rgba(255, 255, 255, 0.45);
	}

	.liquid-switch-thumb {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 16px;
		height: 16px;
		border-radius: 9999px;
		background: linear-gradient(180deg, #ffffff 0%, #dbeafe 100%);
		box-shadow:
			0 2px 6px rgba(2, 10, 32, 0.65),
			inset 0 1px 0 rgba(255, 255, 255, 0.95);
		transition: transform 0.24s var(--ease-liquid);
	}

	.liquid-toggle-row.checked .liquid-switch-thumb {
		transform: translateX(18px);
	}
</style>
