<script lang="ts">
	import Filter from '$lib/filter.svelte';
	import LiquidSelect, { type LiquidSelectOption } from '$lib/liquid-select.svelte';
	import ShuttleView from '$lib/shuttle-view.svelte';
	import {
		defaultShuttleFilters,
		filterShuttles,
		getShuttles,
		fetchCatalogPublicState,
		mergeCatalogWithOverrides,
		normalizeGroup,
		shuttleConfig,
		type CatalogPublicState,
		type ShuttleClass,
		type ShuttleEngine,
		type ShuttleGroup,
		type ShuttleHullClass,
		type ShuttleSize,
		type ShuttleSort
	} from '$lib';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';

	const baseShuttles = getShuttles();
	let catalogState = $state<CatalogPublicState | null>(null);
	const shuttles = $derived(mergeCatalogWithOverrides(baseShuttles, catalogState));
	let filters = $state({
		...defaultShuttleFilters
	});

	const roleOptions = shuttleConfig.classes;

	const hullOrder: ShuttleHullClass[] = [
		'battleship',
		'carrier',
		'cruiser',
		'destroyer',
		'frigate',
		'corvette',
		'fighter',
		'shuttle',
		'station'
	];

	const hullCounts = $derived.by(() => {
		const counts: Partial<Record<ShuttleHullClass, number>> = {};
		for (const s of shuttles) {
			counts[s.hullClass] = (counts[s.hullClass] || 0) + 1;
		}
		return counts;
	});

	onMount(() => {
		const params = page.url.searchParams;
		if (params.has('q')) filters.name = params.get('q') ?? '';
		if (params.has('group'))
			filters.group = normalizeGroup(params.get('group') ?? '') as ShuttleGroup;
		if (params.has('hull')) filters.hullClass = (params.get('hull') as ShuttleHullClass) ?? '';
		if (params.has('size')) filters.size = (params.get('size') as ShuttleSize) ?? '';
		if (params.has('engine')) filters.engine = (params.get('engine') as ShuttleEngine) ?? '';
		if (params.has('class')) {
			const classes = params.get('class')?.split(',').filter(Boolean) as ShuttleClass[];
			if (classes.length) filters.shuttleClass = classes;
		}
		if (params.get('sale') === '1') filters.onlyForSale = true;
		if (params.get('voucher') === '1') filters.onlyVoucher = true;
		if (params.has('sort')) filters.sortBy = (params.get('sort') as ShuttleSort) ?? 'default';

		fetchCatalogPublicState().then((st) => {
			catalogState = st;
		});
		const onCatalogUpdate = () => {
			fetchCatalogPublicState(true).then((st) => {
				catalogState = st;
			});
		};
		window.addEventListener('webmap:catalog_updated', onCatalogUpdate);
		return () => window.removeEventListener('webmap:catalog_updated', onCatalogUpdate);
	});

	$effect(() => {
		if (!browser) return;
		const params = new SvelteURLSearchParams();
		if (filters.name) params.set('q', filters.name);
		if (filters.group) params.set('group', filters.group);
		if (filters.hullClass) params.set('hull', filters.hullClass);
		if (filters.size) params.set('size', filters.size);
		if (filters.engine) params.set('engine', filters.engine);
		if (filters.shuttleClass.length > 0) params.set('class', filters.shuttleClass.join(','));
		if (filters.onlyForSale) params.set('sale', '1');
		if (filters.onlyVoucher) params.set('voucher', '1');
		if (filters.sortBy !== 'default') params.set('sort', filters.sortBy);

		const search = params.toString();
		const targetUrl = search ? resolve(`/?${search}`) : resolve('/');
		const currentSearch = page.url.search;
		const expectedSearch = search ? `?${search}` : '';
		if (currentSearch !== expectedSearch) {
			goto(targetUrl, { replaceState: true, keepFocus: true, noScroll: true });
		}
	});

	const filteredShuttles = $derived(filterShuttles(shuttles, filters));

	const sortOptions: LiquidSelectOption[] = [
		{ value: 'default', label: 'По умолчанию' },
		{ value: 'price-asc', label: 'Сначала дешевле' },
		{ value: 'price-desc', label: 'Сначала дороже' },
		{ value: 'name-asc', label: 'По названию (А-Я)' },
		{ value: 'name-desc', label: 'По названию (Я-А)' }
	];

	function resetFilters() {
		filters.name = defaultShuttleFilters.name;
		filters.group = defaultShuttleFilters.group;
		filters.hullClass = defaultShuttleFilters.hullClass;
		filters.size = defaultShuttleFilters.size;
		filters.shuttleClass = [...defaultShuttleFilters.shuttleClass];
		filters.engine = defaultShuttleFilters.engine;
		filters.onlyForSale = defaultShuttleFilters.onlyForSale;
		filters.onlyVoucher = defaultShuttleFilters.onlyVoucher;
		filters.sortBy = defaultShuttleFilters.sortBy;
	}
</script>

<div class="page-layout">
	<!-- Sidebar -->
	<aside class="sidebar-wrap">
		<Filter
			className="md:sticky md:top-[84px]"
			bind:filters
			shipyardOptions={shuttleConfig.shipyard}
			hullOptions={shuttleConfig.hullClasses}
			classOptions={roleOptions}
			engineOptions={shuttleConfig.engines}
			sizeOptions={shuttleConfig.sizes}
			onReset={resetFilters}
		/>
	</aside>

	<!-- Main content -->
	<main class="catalog-main">
		<!-- Hull class quick filter tabs -->
		<div class="hull-chips-bar" role="tablist" aria-label="Классы кораблей">
			<button
				type="button"
				class="hull-chip"
				class:active={filters.hullClass === ''}
				onclick={() => (filters.hullClass = '')}
			>
				<span class="chip-name">Все корабли</span>
				<span class="chip-count">{shuttles.length}</span>
			</button>
			{#each hullOrder as hullKey (hullKey)}
				{#if hullCounts[hullKey]}
					<button
						type="button"
						class="hull-chip"
						class:active={filters.hullClass === hullKey}
						onclick={() => (filters.hullClass = filters.hullClass === hullKey ? '' : hullKey)}
					>
						<span class="chip-name">{shuttleConfig.hullClasses[hullKey]}</span>
						<span class="chip-count">{hullCounts[hullKey]}</span>
					</button>
				{/if}
			{/each}
		</div>

		<!-- Results header bar -->
		<div class="results-bar" role="status" aria-live="polite">
			<div class="results-info">
				<span class="results-count">{filteredShuttles.length}</span>
				<span class="results-label">
					{filteredShuttles.length === 1
						? 'шаттл'
						: filteredShuttles.length >= 2 && filteredShuttles.length <= 4
							? 'шаттла'
							: 'шаттлов'}
				</span>
				<span class="results-sep" aria-hidden="true">/</span>
				<span class="results-total">{shuttles.length} всего</span>
			</div>
			<div class="results-controls">
				<label class="sort-label" for="catalog-sort">Сортировка:</label>
				<LiquidSelect
					id="catalog-sort"
					variant="pill"
					align="right"
					ariaLabel="Сортировка"
					options={sortOptions}
					bind:value={filters.sortBy}
					className="sort-select-wrap"
				/>
			</div>
		</div>

		<!-- Grid -->
		{#if filteredShuttles.length > 0}
			<div class="shuttle-grid">
				{#each filteredShuttles as shuttle (shuttle.id)}
					<ShuttleView {shuttle} />
				{/each}
			</div>
		{:else}
			<!-- Empty state -->
			<div class="empty-state">
				<div class="empty-icon" aria-hidden="true">
					<svg
						width="44"
						height="44"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.25"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
						<line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />
					</svg>
				</div>
				<span class="empty-title">Шаттлы не найдены</span>
				<span class="empty-sub">Попробуйте изменить параметры поиска или сбросить активные фильтры</span>
				<button type="button" class="empty-reset-btn" onclick={resetFilters}>
					Сбросить фильтры
				</button>
			</div>
		{/if}
	</main>
</div>

<style>
	.page-layout {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 20px 16px;
		width: 100%;
		flex: 1;
		max-width: 1600px;
		margin: 0 auto;
	}

	@media (min-width: 768px) {
		.page-layout {
			flex-direction: row;
			align-items: flex-start;
			padding: 24px 24px;
			gap: 24px;
		}
	}

	/* Sidebar */
	.sidebar-wrap {
		width: 100%;
		position: relative;
		z-index: 30;
	}
	@media (min-width: 768px) {
		.sidebar-wrap {
			width: 260px;
			flex-shrink: 0;
		}
	}

	/* Main */
	.catalog-main {
		display: flex;
		flex-direction: column;
		gap: 16px;
		flex: 1;
		min-width: 0;
	}

	/* Hull chips quick filter */
	.hull-chips-bar {
		display: flex;
		align-items: center;
		gap: 6px;
		overflow-x: auto;
		padding: 2px 2px 6px 2px;
		scrollbar-width: thin;
		scrollbar-color: var(--border) transparent;
	}

	.hull-chips-bar::-webkit-scrollbar {
		height: 4px;
	}

	.hull-chips-bar::-webkit-scrollbar-thumb {
		background: var(--border);
		border-radius: 4px;
	}

	.hull-chip {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 7px 13px;
		border-radius: 9999px;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.1) 0%, transparent 55%),
			rgba(10, 30, 74, 0.42);
		border: 1px solid rgba(147, 213, 255, 0.2);
		backdrop-filter: blur(14px) saturate(180%);
		-webkit-backdrop-filter: blur(14px) saturate(180%);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.22);
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: 0.8rem;
		white-space: nowrap;
		cursor: pointer;
		transition:
			border-color 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid),
			transform 0.15s var(--ease-liquid);
		user-select: none;
	}

	.hull-chip:hover {
		border-color: rgba(186, 230, 253, 0.42);
		color: #ffffff;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.16) 0%, transparent 60%),
			rgba(20, 56, 128, 0.54);
	}

	.hull-chip:active {
		transform: scale(0.97);
	}

	.hull-chip.active {
		border-color: rgba(186, 230, 253, 0.58);
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.3) 100%);
		color: #ffffff;
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.44),
			0 8px 22px -8px rgba(56, 189, 248, 0.52);
	}

	.chip-name {
		font-weight: 500;
	}

	.chip-count {
		font-family: var(--font-mono);
		font-size: 0.71rem;
		padding: 1px 7px;
		border-radius: 9999px;
		background: rgba(56, 189, 248, 0.12);
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.hull-chip.active .chip-count {
		background: rgba(224, 242, 254, 0.22);
		color: #ffffff;
		font-weight: 600;
	}

	/* Results bar */
	.results-bar {
		position: relative;
		z-index: 25;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 10px 16px;
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.08) 0%, transparent 50%),
			rgba(9, 26, 66, 0.44);
		backdrop-filter: blur(18px) saturate(185%);
		-webkit-backdrop-filter: blur(18px) saturate(185%);
		border: 1px solid rgba(147, 213, 255, 0.2);
		border-radius: 18px;
		box-shadow:
			0 16px 38px -12px rgba(2, 10, 32, 0.8),
			inset 0 1px 1px rgba(224, 242, 254, 0.26);
	}

	.results-info {
		display: flex;
		align-items: baseline;
		gap: 6px;
		font-family: var(--font-mono);
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
	}

	.results-count {
		font-size: 1.08rem;
		font-weight: 700;
		color: var(--accent);
		font-family: var(--font-display);
	}

	.results-label {
		color: var(--text-muted);
	}

	.results-sep {
		color: var(--text-dim);
		margin: 0 2px;
	}

	.results-total {
		color: var(--text-dim);
	}

	.results-controls {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.sort-label {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		color: var(--text-dim);
		white-space: nowrap;
	}

	:global(.sort-select-wrap) {
		width: auto !important;
		min-width: 175px;
	}

	@media (max-width: 639px) {
		.results-bar {
			flex-direction: column;
			align-items: stretch;
			gap: 10px;
		}
		.results-controls {
			justify-content: space-between;
		}
		:global(.sort-select-wrap) {
			flex: 1;
		}
	}

	/* Grid */
	.shuttle-grid {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 1fr;
		gap: 14px;
	}

	@media (min-width: 640px) {
		.shuttle-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (min-width: 1100px) {
		.shuttle-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (min-width: 1440px) {
		.shuttle-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	/* Empty state */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 64px 24px;
		text-align: center;
		border-radius: 22px;
		background: rgba(9, 26, 66, 0.4);
		border: 1px solid rgba(147, 213, 255, 0.18);
		box-shadow: inset 0 1px 1px rgba(224, 242, 254, 0.2);
	}

	.empty-icon {
		color: var(--accent);
		opacity: 0.65;
	}

	.empty-title {
		font-family: var(--font-display);
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--text);
		letter-spacing: -0.015em;
	}

	.empty-sub {
		font-size: 0.85rem;
		color: var(--text-muted);
		max-width: 40ch;
	}

	.empty-reset-btn {
		margin-top: 6px;
		padding: 8px 18px;
		border-radius: 9999px;
		border: 1px solid rgba(56, 189, 248, 0.4);
		background: rgba(56, 189, 248, 0.14);
		color: #e0f2fe;
		font-family: var(--font-display);
		font-size: 0.82rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background 0.2s var(--ease-liquid),
			transform 0.15s var(--ease-liquid);
	}
	.empty-reset-btn:hover {
		background: rgba(56, 189, 248, 0.24);
	}
	.empty-reset-btn:active {
		transform: scale(0.98);
	}
</style>
