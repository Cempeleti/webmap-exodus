<script lang="ts">
	import Button from '$lib/button.svelte';
	import ImageModal from '$lib/image-modal.svelte';
	import LiquidSelect, { type LiquidSelectOption } from '$lib/liquid-select.svelte';
	import {
		fetchCommunityShuttles,
		getCommunityShuttles,
		toggleCommunityLikeRemote,
		isCommunityShuttleLiked,
		publishToCommunityRemote,
		deleteCommunitySubmissionRemote,
		importCommunityShuttleRemote,
		canDeleteCommunityShuttle,
		getUserGalleryAsync,
		deleteFromUserGalleryAsync,
		shuttleConfig,
		type CommunityShuttle,
		type UserGalleryItem
	} from '$lib';
	import { base, resolve } from '$app/paths';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import configJson from '$root/config.json' with { type: 'json' };

	let activeTab = $state<'community' | 'personal'>('community');

	let communityList = $state<CommunityShuttle[]>([]);
	let personalList = $state<UserGalleryItem[]>([]);
	let isLoadingCommunity = $state(true);
	let storageConfigured = $state(true);
	let storageMode = $state('unknown');

	let searchQuery = $state('');
	let selectedSize = $state('all');
	let selectedTag = $state('all');
	let sortBy = $state<'likes-desc' | 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc'>('likes-desc');

	const sizeFilterOptions: LiquidSelectOption[] = [
		{ value: 'all', label: 'Все размеры' },
		{ value: 'micro', label: 'Микро' },
		{ value: 'small', label: 'Малый' },
		{ value: 'medium', label: 'Средний' },
		{ value: 'large', label: 'Крупный' }
	];

	const gallerySortOptions = $derived<LiquidSelectOption[]>([
		...(activeTab === 'community' ? [{ value: 'likes-desc', label: 'По популярности' }] : []),
		{ value: 'date-desc', label: 'Сначала новые' },
		{ value: 'date-asc', label: 'Сначала старые' },
		{ value: 'name-asc', label: 'По имени (А-Я)' },
		{ value: 'name-desc', label: 'По имени (Я-А)' }
	]);

	let previewImage = $state<{ src: string; alt: string } | null>(null);
	let copiedId = $state<string | null>(null);
	let toastMessage = $state<string | null>(null);

	// Publish Modal State
	let showPublishModal = $state(false);
	let publishTarget = $state<UserGalleryItem | null>(null);
	let publishAuthor = $state('Инженер Станции');
	let publishTags = $state('боевой, кастом');
	let isPublishing = $state(false);
	let publishError = $state<string | null>(null);

	// Import Modal State
	let showImportModal = $state(false);
	let importInput = $state('');
	let isImporting = $state(false);
	let importError = $state<string | null>(null);

	function showToast(msg: string) {
		toastMessage = msg;
		setTimeout(() => {
			if (toastMessage === msg) toastMessage = null;
		}, 3000);
	}

	async function refreshCommunity() {
		if (!browser) return;
		isLoadingCommunity = true;
		try {
			const res = await fetchCommunityShuttles();
			communityList = res.shuttles;
			storageConfigured = res.configured;
			storageMode = res.storageMode;
		} catch {
			communityList = getCommunityShuttles();
		} finally {
			isLoadingCommunity = false;
		}
	}

	async function refreshPersonal() {
		if (!browser) return;
		personalList = await getUserGalleryAsync();
	}

	async function refreshData() {
		if (!browser) return;
		const storedNick = localStorage.getItem('webmap_author_nickname');
		if (storedNick) publishAuthor = storedNick;
		await Promise.all([refreshCommunity(), refreshPersonal()]);
	}

	onMount(() => {
		refreshData();
		const handleCommunity = () => {
			refreshCommunity();
		};
		const handlePersonal = () => {
			refreshPersonal();
		};

		window.addEventListener('webmap:community_updated', handleCommunity);
		window.addEventListener('webmap:gallery_updated', handlePersonal);
		window.addEventListener('storage', refreshData);

		return () => {
			window.removeEventListener('webmap:community_updated', handleCommunity);
			window.removeEventListener('webmap:gallery_updated', handlePersonal);
			window.removeEventListener('storage', refreshData);
		};
	});

	// Extract all unique tags across community items
	const availableTags = $derived.by(() => {
		const tagSet = new Set<string>();
		for (const item of communityList) {
			if (item.tags) {
				for (const t of item.tags) {
					if (t) tagSet.add(t.toLowerCase());
				}
			}
		}
		return Array.from(tagSet);
	});

	// Filtered Community List
	const filteredCommunity = $derived.by(() => {
		let list = [...communityList];

		if (searchQuery.trim()) {
			const q = searchQuery.toLowerCase().trim();
			list = list.filter(
				(item) =>
					item.name.toLowerCase().includes(q) ||
					(item.author && item.author.toLowerCase().includes(q)) ||
					(item.description && item.description.toLowerCase().includes(q)) ||
					(item.tags && item.tags.some((t) => t.toLowerCase().includes(q)))
			);
		}

		if (selectedSize !== 'all') {
			list = list.filter((item) => item.size === selectedSize);
		}

		if (selectedTag !== 'all') {
			list = list.filter(
				(item) => item.tags && item.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
			);
		}

		list.sort((a, b) => {
			if (sortBy === 'likes-desc') {
				const diff = (b.likes ?? 0) - (a.likes ?? 0);
				if (diff !== 0) return diff;
				return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
			}
			if (sortBy === 'date-desc') {
				return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
			}
			if (sortBy === 'date-asc') {
				return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
			}
			if (sortBy === 'name-asc') {
				return a.name.localeCompare(b.name, 'ru');
			}
			if (sortBy === 'name-desc') {
				return b.name.localeCompare(a.name, 'ru');
			}
			return 0;
		});

		return list;
	});

	// Filtered Personal List
	const filteredPersonal = $derived.by(() => {
		let list = [...personalList];

		if (searchQuery.trim()) {
			const q = searchQuery.toLowerCase().trim();
			list = list.filter(
				(item) =>
					item.name.toLowerCase().includes(q) ||
					(item.description && item.description.toLowerCase().includes(q))
			);
		}

		if (selectedSize !== 'all') {
			list = list.filter((item) => item.size === selectedSize);
		}

		list.sort((a, b) => {
			if (sortBy === 'date-desc') {
				return (
					new Date(b.updatedAt || b.createdAt).getTime() -
					new Date(a.updatedAt || a.createdAt).getTime()
				);
			}
			if (sortBy === 'date-asc') {
				return (
					new Date(a.updatedAt || a.createdAt).getTime() -
					new Date(b.updatedAt || b.createdAt).getTime()
				);
			}
			if (sortBy === 'name-asc') {
				return a.name.localeCompare(b.name, 'ru');
			}
			if (sortBy === 'name-desc') {
				return b.name.localeCompare(a.name, 'ru');
			}
			return (
				new Date(b.updatedAt || b.createdAt).getTime() -
				new Date(a.updatedAt || a.createdAt).getTime()
			);
		});

		return list;
	});

	async function handleToggleLike(id: string) {
		const currentlyLiked = isCommunityShuttleLiked(id);
		const delta = currentlyLiked ? -1 : 1;
		communityList = communityList.map((item) =>
			item.id === id ? { ...item, likes: Math.max(0, (item.likes ?? 0) + delta) } : item
		);
		const result = await toggleCommunityLikeRemote(id);
		if (typeof result.likes === 'number') {
			communityList = communityList.map((item) =>
				item.id === id ? { ...item, likes: result.likes } : item
			);
		}
	}

	function handleEditCommunity(item: CommunityShuttle) {
		if (item.yamlContent) {
			sessionStorage.setItem('editor_load_yaml', item.yamlContent);
			window.location.href = resolve('/editor?loadSession=1');
		} else if (item.yamlUrl) {
			window.location.href = resolve(`/editor?loadUrl=${encodeURIComponent(item.yamlUrl)}`);
		} else if (item.mapPath) {
			const cleanMap = item.mapPath.replace('maps/by-id/', '').replace('.yml', '');
			window.location.href = resolve(`/editor?shuttle=${encodeURIComponent(cleanMap)}`);
		} else {
			window.location.href = resolve('/editor');
		}
	}

	function handleEditPersonal(item: UserGalleryItem) {
		if (item.yamlContent) {
			sessionStorage.setItem('editor_load_yaml', item.yamlContent);
			window.location.href = resolve('/editor?loadSession=1');
		} else if (item.shareUrl) {
			window.location.href = resolve(`/editor?loadUrl=${encodeURIComponent(item.shareUrl)}`);
		} else {
			window.location.href = resolve('/editor');
		}
	}

	function handleDownloadImage(item: { name: string; image: string }) {
		if (!item.image) return;
		const a = document.createElement('a');
		a.href = item.image;
		a.download = `${item.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'shuttle'}-render.png`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}

	async function handleDownloadYaml(item: { name: string; yamlContent?: string; yamlUrl?: string; mapPath?: string }) {
		const fileName = `${item.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'shuttle'}.yml`;
		if (item.yamlContent) {
			const blob = new Blob([item.yamlContent], { type: 'text/yaml' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = fileName;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			URL.revokeObjectURL(url);
		} else if (item.yamlUrl) {
			try {
				const res = await fetch(item.yamlUrl);
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				const text = await res.text();
				const blob = new Blob([text], { type: 'text/yaml' });
				const url = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = fileName;
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				URL.revokeObjectURL(url);
			} catch {
				window.open(item.yamlUrl, '_blank');
			}
		} else if (item.mapPath) {
			const resolvedPath = `${base}/${item.mapPath.startsWith('static/') ? item.mapPath.slice(7) : `editor/${item.mapPath}`}`;
			const a = document.createElement('a');
			a.href = resolvedPath;
			a.download = fileName;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
		}
	}

	async function handleCopyCommunityShare(item: CommunityShuttle) {
		const url = item.shareUrl || `${window.location.origin}${resolve(`/shuttle?communityId=${item.id}`)}`;
		try {
			await navigator.clipboard.writeText(url);
			copiedId = item.id;
			showToast('Ссылка на шаттл скопирована!');
			setTimeout(() => {
				if (copiedId === item.id) copiedId = null;
			}, 2500);
		} catch (e) {
			console.error('Failed to copy link:', e);
		}
	}

	async function handleCopyPersonalShare(item: UserGalleryItem) {
		const url = item.shareUrl || `${window.location.origin}${resolve(`/shuttle?galleryId=${item.id}`)}`;
		try {
			await navigator.clipboard.writeText(url);
			copiedId = item.id;
			showToast('Ссылка на шаттл скопирована!');
			setTimeout(() => {
				if (copiedId === item.id) copiedId = null;
			}, 2500);
		} catch (e) {
			console.error('Failed to copy link:', e);
		}
	}

	async function handleDeletePersonal(item: UserGalleryItem) {
		if (confirm(`Удалить «${item.name}» из личной галереи?`)) {
			await deleteFromUserGalleryAsync(item.id);
			await refreshPersonal();
			showToast('Шаттл удален из вашей галереи');
		}
	}

	async function handleDeleteCommunitySubmission(item: CommunityShuttle) {
		if (confirm(`Удалить вашу публикацию «${item.name}» из общественной галереи?`)) {
			try {
				await deleteCommunitySubmissionRemote(item.id);
				await refreshCommunity();
				showToast('Публикация удалена из общественной галереи');
			} catch (e: any) {
				showToast(e?.message || 'Не удалось удалить публикацию');
			}
		}
	}

	function openPublishModal(item: UserGalleryItem) {
		publishTarget = item;
		publishTags = 'боевой, кастом';
		publishError = null;
		showPublishModal = true;
	}

	async function confirmPublish() {
		if (!publishTarget || isPublishing) return;
		isPublishing = true;
		publishError = null;
		const tags = publishTags
			.split(',')
			.map((t) => t.trim())
			.filter(Boolean);

		try {
			await publishToCommunityRemote({
				name: publishTarget.name,
				author: publishAuthor.trim() || 'Инженер Станции',
				description: publishTarget.description,
				tileWidth: publishTarget.tileWidth,
				tileHeight: publishTarget.tileHeight,
				entityCount: publishTarget.entityCount,
				size: publishTarget.size,
				hullClass: publishTarget.hullClass,
				image: publishTarget.image,
				yamlContent: publishTarget.yamlContent,
				shareUrl: publishTarget.shareUrl,
				shareExpiresAt: publishTarget.shareExpiresAt,
				tags
			});

			if (browser) {
				localStorage.setItem('webmap_author_nickname', publishAuthor.trim());
			}

			showPublishModal = false;
			publishTarget = null;
			activeTab = 'community';
			await refreshCommunity();
			showToast('Шаттл опубликован для всех');
		} catch (e: any) {
			publishError = e?.message || 'Не удалось опубликовать шаттл в общественную галерею';
		} finally {
			isPublishing = false;
		}
	}

	async function handleImportLink() {
		if (!importInput.trim()) return;
		isImporting = true;
		importError = null;

		try {
			let url = importInput.trim();
			// If it's a full webmap URL, extract share param
			if (url.includes('share=')) {
				const params = new URL(url).searchParams;
				url = params.get('share') || url;
			}
			if (!url.startsWith('http://') && !url.startsWith('https://')) {
				url = `https://trystocare.com/${url}`;
			}

			const res = await fetch(url);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const manifest = await res.json();

			if (!manifest || !manifest.imageUrl) {
				throw new Error('Некорректный манифест шаттла');
			}

			await importCommunityShuttleRemote(manifest);
			showImportModal = false;
			importInput = '';
			activeTab = 'community';
			await refreshCommunity();
			showToast('Шаттл успешно импортирован для всех в общественную галерею!');
		} catch (e: any) {
			importError = e.message || 'Не удалось загрузить шаттл по ссылке';
		} finally {
			isImporting = false;
		}
	}

	function formatDate(isoStr: string): string {
		try {
			const d = new Date(isoStr);
			return d.toLocaleDateString('ru-RU', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric'
			});
		} catch {
			return isoStr;
		}
	}
</script>

<svelte:head>
	<title>Галерея шаттлов — {configJson.name}</title>
	<meta
		name="description"
		content="Общественная и пользовательская галерея кастомных шаттлов Space Station 14."
	/>
</svelte:head>

<div class="gallery-container">
	<!-- Top Bar -->
	<div class="gallery-header">
		<div class="header-titles">
			<h1 class="gallery-title">Галерея шаттлов</h1>
			<p class="gallery-subtitle">
				Коллекция космических судов Space Station 14: исследуйте работы сообщества, делитесь своими проектами, загружайте карты и редактируйте их в один клик.
			</p>
		</div>

		<div class="header-actions">
			<button class="btn-import" onclick={() => (showImportModal = true)} title="Импортировать шаттл по ссылке">
				<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
					<polyline points="7 10 12 15 17 10"></polyline>
					<line x1="12" y1="15" x2="12" y2="3"></line>
				</svg>
				Импорт по ссылке
			</button>
			<a href={resolve('/editor')} class="btn-create">
				<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<line x1="12" y1="5" x2="12" y2="19"></line>
					<line x1="5" y1="12" x2="19" y2="12"></line>
				</svg>
				Создать в редакторе
			</a>
			<a href={resolve('/')} class="btn-catalog">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<rect x="3" y="3" width="7" height="7" rx="1.5" />
					<rect x="14" y="3" width="7" height="7" rx="1.5" />
					<rect x="14" y="14" width="7" height="7" rx="1.5" />
					<rect x="3" y="14" width="7" height="7" rx="1.5" />
				</svg>
				Каталог
			</a>
		</div>
	</div>

	<!-- Navigation Tabs -->
	<div class="gallery-tabs">
		<button
			class="tab-btn {activeTab === 'community' ? 'active' : ''}"
			onclick={() => {
				activeTab = 'community';
				sortBy = 'likes-desc';
			}}
		>
			<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<circle cx="12" cy="12" r="10" />
				<path d="M2 12h20" />
				<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
			</svg>
			<span class="tab-text">Общественная галерея</span>
			<span class="tab-count">{communityList.length}</span>
		</button>

		<button
			class="tab-btn {activeTab === 'personal' ? 'active' : ''}"
			onclick={() => {
				activeTab = 'personal';
				sortBy = 'date-desc';
			}}
		>
			<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
				<circle cx="12" cy="7" r="4" />
			</svg>
			<span class="tab-text">Моя галерея</span>
			<span class="tab-count">{personalList.length}</span>
		</button>
	</div>

	<!-- Controls: Search & Filters -->
	<div class="gallery-controls">
		<div class="search-box">
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="search-icon">
				<circle cx="11" cy="11" r="8"></circle>
				<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
			</svg>
			<input
				type="text"
				bind:value={searchQuery}
				placeholder={activeTab === 'community'
					? 'Поиск по названию, автору, тегу или описанию...'
					: 'Поиск по названию или описанию...'}
				class="search-input"
			/>
			{#if searchQuery}
				<button class="clear-btn" onclick={() => (searchQuery = '')}>✕</button>
			{/if}
		</div>

		<div class="filter-group">
			<LiquidSelect
				variant="pill"
				align="right"
				ariaLabel="Фильтр по размеру"
				options={sizeFilterOptions}
				bind:value={selectedSize}
				className="gallery-select-wrap"
			/>

			<LiquidSelect
				variant="pill"
				align="right"
				ariaLabel="Сортировка галереи"
				options={gallerySortOptions}
				bind:value={sortBy}
				className="gallery-select-wrap"
			/>
		</div>
	</div>

	<!-- Tags Bar for Community Tab -->
	{#if activeTab === 'community' && availableTags.length > 0}
		<div class="tags-bar">
			<span class="tags-label">Теги:</span>
			<button
				class="tag-pill {selectedTag === 'all' ? 'active' : ''}"
				onclick={() => (selectedTag = 'all')}
			>
				Все
			</button>
			{#each availableTags as tag}
				<button
					class="tag-pill {selectedTag === tag ? 'active' : ''}"
					onclick={() => (selectedTag = selectedTag === tag ? 'all' : tag)}
				>
					{tag}
				</button>
			{/each}
		</div>
	{/if}

	<!-- Gallery Content -->
	{#if activeTab === 'community'}
		{#if !storageConfigured && storageMode === 'unconfigured'}
			<div class="storage-warning-banner">
				<span class="warn-icon" aria-hidden="true">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
						<line x1="12" y1="9" x2="12" y2="13" />
						<line x1="12" y1="17" x2="12.01" y2="17" />
					</svg>
				</span>
				<div>
					<strong>Серверное хранилище на Vercel ещё не подключено.</strong>
					<span>Чтобы шаттлы сохранялись для всех пользователей, откройте проект в панели Vercel → <b>Storage → Create Database → Blob</b> (или добавьте переменную окружения <code>GITHUB_TOKEN</code>) и сделайте Redeploy.</span>
				</div>
			</div>
		{/if}

		<!-- Community Grid -->
		{#if isLoadingCommunity && communityList.length === 0}
			<div class="empty-state">
				<div class="empty-icon" aria-hidden="true">
					<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="12" cy="12" r="10" />
						<polyline points="12 6 12 12 16 14" />
					</svg>
				</div>
				<h2 class="empty-title">Загрузка общественной галереи...</h2>
				<p class="empty-desc">Получаем список шаттлов, опубликованных игроками.</p>
			</div>
		{:else if communityList.length === 0}
			<div class="empty-state">
				<div class="empty-icon" aria-hidden="true">
					<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="12" cy="12" r="10" />
						<path d="M2 12h20" />
						<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
					</svg>
				</div>
				<h2 class="empty-title">В общественной галерее пока нет опубликованных шаттлов</h2>
				<p class="empty-desc">
					Станьте первым, кто опубликует свой проект! Вы можете построить шаттл в редакторе карт или модифицировать любой корабль из каталога и нажать «Опубликовать в общественную галерею».
				</p>
				<div class="empty-actions">
					<a href={resolve('/editor')} class="btn-primary-lg">
						Создать в редакторе
					</a>
					<button class="btn-secondary-lg" onclick={() => (showImportModal = true)}>
						Импортировать по ссылке
					</button>
					<a href={resolve('/')} class="btn-secondary-lg">
						Выбрать из каталога
					</a>
				</div>
			</div>
		{:else if filteredCommunity.length === 0}
			<div class="no-results">
				<p>По выбранным фильтрам ничего не найдено в общественной галерее.</p>
				<button
					class="btn-reset"
					onclick={() => {
						searchQuery = '';
						selectedSize = 'all';
						selectedTag = 'all';
					}}
				>
					Сбросить фильтры
				</button>
			</div>
		{:else}
			<div class="gallery-grid">
				{#each filteredCommunity as item (item.id)}
					<div class="shuttle-card hud-corner {item.featured ? 'featured-card' : ''}">
						<!-- Card Preview Image -->
						<div
							class="card-image-box"
							onclick={() => (previewImage = { src: item.image, alt: item.name })}
							role="button"
							tabindex="0"
							onkeydown={(e) => {
								if (e.key === 'Enter') previewImage = { src: item.image, alt: item.name };
							}}
							title="Нажмите для полноразмерного просмотра"
						>
							<img src={item.image} alt={item.name} class="card-img" />

							<div class="card-top-badges">
								<span class="size-badge size-{item.size}">
									{shuttleConfig.sizes[item.size] ?? item.size}
								</span>
								<span class="dim-badge">
									{item.tileWidth}×{item.tileHeight}
								</span>
							</div>

							<!-- Like Heart Button -->
							<button
								type="button"
								class="like-btn {isCommunityShuttleLiked(item.id) ? 'liked' : ''}"
								onclick={(e) => {
									e.stopPropagation();
									handleToggleLike(item.id);
								}}
								title={isCommunityShuttleLiked(item.id) ? 'Вам понравилось' : 'Поставить лайк'}
								aria-label="Лайк"
							>
								<svg width="13" height="13" viewBox="0 0 24 24" fill={isCommunityShuttleLiked(item.id) ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
								</svg>
								<span class="like-count">{item.likes ?? 0}</span>
							</button>

							<div class="img-hover-hint">
								<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<circle cx="11" cy="11" r="8"></circle>
									<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
								</svg>
							</div>
						</div>

						<!-- Card Body -->
						<div class="card-body">
							<div class="card-author-row">
								<span class="card-author">
									<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
										<circle cx="12" cy="7" r="4" />
									</svg>
									{item.author}
								</span>
								{#if canDeleteCommunityShuttle(item)}
									<span class="my-badge">Вы автор</span>
								{/if}
								{#if item.featured}
									<span class="featured-badge">Выбор редакции</span>
								{/if}
							</div>

							<h3 class="card-title">{item.name}</h3>

							{#if item.description}
								<p class="card-desc">{item.description}</p>
							{/if}

							{#if item.tags && item.tags.length > 0}
								<div class="card-tags">
									{#each item.tags as t}
										<span class="card-tag">{t}</span>
									{/each}
								</div>
							{/if}

							<div class="card-stats">
								<span class="stat-item">
									<span class="stat-lbl">Сущностей:</span>
									<span class="stat-val">{item.entityCount}</span>
								</span>
								<span class="stat-item">
									<span class="stat-lbl">Добавлен:</span>
									<span class="stat-val">{formatDate(item.createdAt)}</span>
								</span>
							</div>

							<!-- Card Actions -->
							<div class="card-actions">
								<a
									href={resolve(`/shuttle?communityId=${encodeURIComponent(item.id)}`)}
									class="action-btn btn-view"
									title="Подробная информация о шаттле"
								>
									Карточка
								</a>

								<button
									class="action-btn btn-edit"
									onclick={() => handleEditCommunity(item)}
									title="Редактировать шаттл в SS14 Map Editor"
								>
									В редактор
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleDownloadYaml(item)}
									title="Скачать файл карты SS14 Grid (.yml)"
									aria-label="Скачать .yml"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
										<polyline points="14 2 14 8 20 8" />
									</svg>
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleDownloadImage(item)}
									title="Скачать PNG рендер"
									aria-label="Скачать PNG"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
										<polyline points="7 10 12 15 17 10" />
										<line x1="12" y1="15" x2="12" y2="3" />
									</svg>
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleCopyCommunityShare(item)}
									title="Скопировать ссылку"
									aria-label="Поделиться"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
										<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
									</svg>
								</button>

								{#if canDeleteCommunityShuttle(item)}
									<button
										class="action-btn btn-icon btn-del"
										onclick={() => handleDeleteCommunitySubmission(item)}
										title="Удалить публикацию"
										aria-label="Удалить"
									>
										<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M3 6h18" />
											<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
											<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
										</svg>
									</button>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else}
		<!-- Personal Grid -->
		{#if personalList.length === 0}
			<div class="empty-state">
				<div class="empty-icon" aria-hidden="true">
					<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
						<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
						<path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
						<path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
						<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
					</svg>
				</div>
				<h2 class="empty-title">В вашей личной галерее пока нет шаттлов</h2>
				<p class="empty-desc">
					Вы можете открыть любой ванильный шаттл из каталога, отредактировать его в редакторе карт и нажать «Сохранить в галерею», либо построить судно с нуля.
				</p>
				<div class="empty-actions">
					<a href={resolve('/')} class="btn-primary-lg">
						Выбрать шаттл в каталоге
					</a>
					<a href={resolve('/editor')} class="btn-secondary-lg">
						Построить шаттл с нуля
					</a>
				</div>
			</div>
		{:else if filteredPersonal.length === 0}
			<div class="no-results">
				<p>По вашему запросу ничего не найдено в личной галерее.</p>
				<button
					class="btn-reset"
					onclick={() => {
						searchQuery = '';
						selectedSize = 'all';
					}}
				>
					Сбросить фильтры
				</button>
			</div>
		{:else}
			<div class="gallery-grid">
				{#each filteredPersonal as item (item.id)}
					<div class="shuttle-card hud-corner">
						<!-- Card Preview Image -->
						<div
							class="card-image-box"
							onclick={() => (previewImage = { src: item.image, alt: item.name })}
							role="button"
							tabindex="0"
							onkeydown={(e) => {
								if (e.key === 'Enter') previewImage = { src: item.image, alt: item.name };
							}}
							title="Нажмите для полноразмерного просмотра"
						>
							<img src={item.image} alt={item.name} class="card-img" />

							<div class="card-top-badges">
								<span class="size-badge size-{item.size}">
									{shuttleConfig.sizes[item.size] ?? item.size}
								</span>
								<span class="dim-badge">
									{item.tileWidth}×{item.tileHeight}
								</span>
							</div>

							<div class="img-hover-hint">
								<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<circle cx="11" cy="11" r="8"></circle>
									<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
								</svg>
							</div>
						</div>

						<!-- Card Body -->
						<div class="card-body">
							<div class="card-author-row">
								<span class="my-badge">Локальное сохранение</span>
							</div>

							<h3 class="card-title">{item.name}</h3>

							{#if item.description}
								<p class="card-desc">{item.description}</p>
							{/if}

							<div class="card-stats">
								<span class="stat-item">
									<span class="stat-lbl">Сущностей:</span>
									<span class="stat-val">{item.entityCount}</span>
								</span>
								<span class="stat-item">
									<span class="stat-lbl">Сохранен:</span>
									<span class="stat-val">{formatDate(item.updatedAt || item.createdAt)}</span>
								</span>
							</div>

							<!-- Card Actions -->
							<div class="card-actions">
								<button
									class="action-btn btn-publish"
									onclick={() => openPublishModal(item)}
									title="Опубликовать этот шаттл в общественную галерею"
								>
									Опубликовать
								</button>

								<button
									class="action-btn btn-edit"
									onclick={() => handleEditPersonal(item)}
									title="Редактировать в SS14 Map Editor"
								>
									Редактор
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleDownloadYaml(item)}
									title="Скачать .yml"
									aria-label="Скачать .yml"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
										<polyline points="14 2 14 8 20 8" />
									</svg>
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleDownloadImage(item)}
									title="Скачать PNG"
									aria-label="Скачать PNG"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
										<polyline points="7 10 12 15 17 10" />
										<line x1="12" y1="15" x2="12" y2="3" />
									</svg>
								</button>

								<button
									class="action-btn btn-icon"
									onclick={() => handleCopyPersonalShare(item)}
									title="Скопировать ссылку"
									aria-label="Поделиться"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
										<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
									</svg>
								</button>

								<button
									class="action-btn btn-icon btn-del"
									onclick={() => handleDeletePersonal(item)}
									title="Удалить из галереи"
									aria-label="Удалить"
								>
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M3 6h18" />
										<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
										<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
									</svg>
								</button>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<!-- Modal: Publish to Community -->
{#if showPublishModal && publishTarget}
	<div
		class="modal-backdrop"
		onclick={() => (showPublishModal = false)}
		onkeydown={(e) => e.key === 'Escape' && (showPublishModal = false)}
		role="presentation"
	>
		<div
			class="modal-dialog"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
		>
			<div class="modal-header">
				<div class="modal-title-row">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="text-sky-400" aria-hidden="true">
						<circle cx="12" cy="12" r="10" />
						<path d="M2 12h20" />
						<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
					</svg>
					<h3>Публикация в общественную галерею</h3>
				</div>
				<button class="modal-close-btn" onclick={() => (showPublishModal = false)} aria-label="Закрыть">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
				</button>
			</div>

			<div class="modal-body">
				<div class="publish-preview">
					<img src={publishTarget.image} alt={publishTarget.name} class="publish-thumb" />
					<div class="publish-info">
						<h4>{publishTarget.name}</h4>
						<p>{publishTarget.tileWidth}×{publishTarget.tileHeight} тайлов, {publishTarget.entityCount} сущностей</p>
					</div>
				</div>

				<div class="form-field">
					<label for="pub-author">Никнейм или позывной автора:</label>
					<input
						id="pub-author"
						type="text"
						bind:value={publishAuthor}
						placeholder="Например: Инженер Сидоров"
						class="form-input"
					/>
				</div>

				<div class="form-field">
					<label for="pub-tags">Теги (через запятую):</label>
					<input
						id="pub-tags"
						type="text"
						bind:value={publishTags}
						placeholder="боевой, шахтерский, скоростной"
						class="form-input"
					/>
				</div>

				<p class="modal-hint">
					Шаттл станет доступен во вкладке «Общественная галерея» для всех посетителей сайта.
				</p>

				{#if publishError}
					<div class="form-error">{publishError}</div>
				{/if}
			</div>

			<div class="modal-footer">
				<button class="btn-cancel" onclick={() => (showPublishModal = false)} disabled={isPublishing}>Отмена</button>
				<button class="btn-confirm-pub" onclick={confirmPublish} disabled={isPublishing}>
					{isPublishing ? 'Публикация...' : 'Опубликовать'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Modal: Import from Link -->
{#if showImportModal}
	<div
		class="modal-backdrop"
		onclick={() => (showImportModal = false)}
		onkeydown={(e) => e.key === 'Escape' && (showImportModal = false)}
		role="presentation"
	>
		<div
			class="modal-dialog"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
		>
			<div class="modal-header">
				<div class="modal-title-row">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="text-sky-400" aria-hidden="true">
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
						<polyline points="7 10 12 15 17 10" />
						<line x1="12" y1="15" x2="12" y2="3" />
					</svg>
					<h3>Импорт шаттла по ссылке</h3>
				</div>
				<button class="modal-close-btn" onclick={() => (showImportModal = false)} aria-label="Закрыть">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
				</button>
			</div>

			<div class="modal-body">
				<p class="modal-hint">
					Вставьте временную ссылку сообщества (например, из Discord или сайта) для добавления шаттла в общественную галерею:
				</p>

				<div class="form-field">
					<input
						type="text"
						bind:value={importInput}
						placeholder="https://.../shuttle?share=... или код sto.care"
						class="form-input font-mono"
					/>
				</div>

				{#if importError}
					<div class="form-error">{importError}</div>
				{/if}
			</div>

			<div class="modal-footer">
				<button class="btn-cancel" onclick={() => (showImportModal = false)}>Отмена</button>
				<button
					class="btn-confirm-pub"
					onclick={handleImportLink}
					disabled={isImporting || !importInput.trim()}
				>
					{isImporting ? 'Загрузка...' : 'Импортировать'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Full-screen Image Preview -->
{#if previewImage}
	<ImageModal
		src={previewImage.src}
		alt={previewImage.alt}
		onClose={() => (previewImage = null)}
	/>
{/if}

<!-- Toast Notification -->
{#if toastMessage}
	<div class="toast-popup">
		{toastMessage}
	</div>
{/if}

<style>
	.gallery-container {
		max-width: 1520px;
		width: 100%;
		margin: 0 auto;
		padding: 28px 20px 80px;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	/* Header */
	.gallery-header {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
		padding-bottom: 20px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.075);
	}

	.header-titles {
		display: flex;
		flex-direction: column;
		gap: 8px;
		max-width: 68ch;
	}

	.gallery-title {
		font-family: var(--font-display);
		font-size: 2rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		color: var(--text-bright);
		margin: 0;
		line-height: 1.08;
	}

	.gallery-subtitle {
		font-size: 0.9rem;
		line-height: 1.55;
		color: var(--text-muted);
		margin: 0;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}

	.btn-create,
	.btn-import,
	.btn-catalog {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 9px 16px;
		border-radius: 9999px;
		font-family: var(--font-display);
		font-size: 0.84rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		text-decoration: none;
		cursor: pointer;
		transition:
			background 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid),
			transform 0.15s var(--ease-liquid);
	}
	.btn-create:active,
	.btn-import:active,
	.btn-catalog:active {
		transform: scale(0.98);
	}

	.btn-create {
		background: linear-gradient(180deg, #0284c7 0%, #1d4ed8 100%);
		color: #ffffff;
		border: 1px solid rgba(186, 230, 253, 0.45);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.52),
			0 10px 26px -8px rgba(37, 99, 235, 0.62);
	}
	.btn-create:hover {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
		color: #ffffff;
	}

	.btn-import {
		background: rgba(56, 189, 248, 0.16);
		color: #e0f2fe;
		border: 1px solid rgba(147, 213, 255, 0.35);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.24);
	}
	.btn-import:hover {
		background: rgba(56, 189, 248, 0.26);
		color: #ffffff;
	}

	.btn-catalog {
		background: rgba(14, 42, 100, 0.42);
		color: var(--text);
		border: 1px solid rgba(147, 213, 255, 0.22);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.18);
	}
	.btn-catalog:hover {
		background: rgba(24, 64, 142, 0.54);
		color: #ffffff;
	}

	/* Tabs — Sapphire Glass Segmented Pill Switcher */
	.gallery-tabs {
		display: inline-flex;
		align-self: flex-start;
		gap: 4px;
		padding: 4px;
		border-radius: 9999px;
		background: rgba(9, 26, 66, 0.48);
		backdrop-filter: blur(18px) saturate(185%);
		-webkit-backdrop-filter: blur(18px) saturate(185%);
		border: 1px solid rgba(147, 213, 255, 0.22);
		box-shadow: inset 0 1px 1px rgba(224, 242, 254, 0.22);
		max-width: 100%;
		overflow-x: auto;
	}

	.tab-btn {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 8px 16px;
		background: transparent;
		border: 1px solid transparent;
		border-radius: 9999px;
		color: var(--text-muted);
		font-family: var(--font-display);
		font-size: 0.86rem;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
		transition: all 0.2s var(--ease-liquid);
	}
	.tab-btn:hover {
		color: var(--text-bright);
	}
	.tab-btn.active {
		color: #ffffff;
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.28) 100%);
		border-color: rgba(186, 230, 253, 0.48);
		box-shadow: inset 0 1px 1px rgba(224, 242, 254, 0.38);
	}

	.tab-count {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		background: rgba(56, 189, 248, 0.14);
		padding: 1px 8px;
		border-radius: 9999px;
		color: var(--text);
		font-variant-numeric: tabular-nums;
	}
	.tab-btn.active .tab-count {
		background: rgba(224, 242, 254, 0.22);
		color: #ffffff;
	}

	/* Controls */
	.gallery-controls {
		position: relative;
		z-index: 25;
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
	}

	.search-box {
		flex: 1;
		min-width: 260px;
		position: relative;
		display: flex;
		align-items: center;
	}

	.search-icon {
		position: absolute;
		left: 14px;
		color: var(--text-dim);
		pointer-events: none;
	}

	.search-input {
		width: 100%;
		padding: 10px 36px 10px 40px;
		background: rgba(6, 18, 48, 0.56);
		border: 1px solid rgba(147, 213, 255, 0.2);
		border-radius: 9999px;
		color: var(--text-bright);
		font-size: 0.86rem;
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.14);
		transition:
			border-color 0.2s var(--ease-liquid),
			box-shadow 0.2s var(--ease-liquid);
	}
	.search-input:focus {
		outline: none;
		border-color: rgba(125, 211, 252, 0.7);
		box-shadow: 0 0 0 3px var(--accent-dim);
	}

	.clear-btn {
		position: absolute;
		right: 12px;
		background: transparent;
		border: none;
		color: var(--text-muted);
		font-size: 0.85rem;
		cursor: pointer;
	}

	.filter-group {
		display: flex;
		gap: 10px;
		align-items: center;
	}

	:global(.gallery-select-wrap) {
		width: auto !important;
		min-width: 155px;
	}

	/* Tags Bar */
	.tags-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
		padding: 9px 14px;
		background: rgba(9, 26, 66, 0.42);
		border-radius: 16px;
		border: 1px solid rgba(147, 213, 255, 0.16);
	}

	.tags-label {
		font-size: 0.74rem;
		color: var(--text-dim);
		font-family: var(--font-mono);
		margin-right: 4px;
	}

	.tag-pill {
		padding: 4px 11px;
		border-radius: 9999px;
		font-size: 0.72rem;
		font-family: var(--font-mono);
		background: rgba(56, 189, 248, 0.08);
		border: 1px solid rgba(147, 213, 255, 0.18);
		color: var(--text-muted);
		cursor: pointer;
		transition: all 0.2s var(--ease-liquid);
	}
	.tag-pill:hover {
		background: rgba(56, 189, 248, 0.16);
		color: #ffffff;
		border-color: rgba(147, 213, 255, 0.36);
	}
	.tag-pill.active {
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.3) 100%);
		color: #ffffff;
		border-color: rgba(186, 230, 253, 0.55);
	}

	/* Grid */
	.gallery-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
		gap: 18px;
	}

	.shuttle-card {
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.09) 0%, transparent 26%),
			linear-gradient(180deg, rgba(10, 30, 74, 0.48) 0%, rgba(6, 18, 48, 0.6) 100%);
		border: 1px solid rgba(147, 213, 255, 0.2);
		border-radius: 20px;
		box-shadow:
			0 22px 48px -14px rgba(2, 10, 32, 0.85),
			inset 0 1px 1px rgba(224, 242, 254, 0.28);
		overflow: hidden;
		display: flex;
		flex-direction: column;
		transition:
			transform 0.25s var(--ease-liquid),
			border-color 0.25s var(--ease-liquid),
			box-shadow 0.25s var(--ease-liquid);
	}
	.shuttle-card:hover {
		transform: translateY(-3px);
		border-color: rgba(186, 230, 253, 0.48);
		box-shadow:
			0 28px 60px -14px rgba(2, 10, 32, 0.92),
			0 0 28px -10px rgba(56, 189, 248, 0.35),
			inset 0 1px 1px rgba(224, 242, 254, 0.4);
	}
	.shuttle-card.featured-card {
		border-color: rgba(125, 211, 252, 0.44);
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.13) 0%, transparent 28%),
			linear-gradient(180deg, rgba(14, 42, 102, 0.56) 0%, rgba(7, 21, 56, 0.68) 100%);
	}

	/* Card Image */
	.card-image-box {
		position: relative;
		width: 100%;
		height: 206px;
		background: radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.12) 0%, rgba(3, 10, 28, 0.88) 76%);
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		cursor: pointer;
		border-bottom: 1px solid rgba(147, 213, 255, 0.15);
	}

	.card-img {
		max-width: 90%;
		max-height: 90%;
		object-fit: contain;
		image-rendering: pixelated;
		transition: transform 0.3s var(--ease-liquid);
	}
	.card-image-box:hover .card-img {
		transform: scale(1.045);
	}

	.card-top-badges {
		position: absolute;
		top: 10px;
		left: 10px;
		display: flex;
		gap: 6px;
	}

	.size-badge {
		font-family: var(--font-mono);
		font-size: 0.65rem;
		font-weight: 600;
		text-transform: uppercase;
		padding: 3px 9px;
		border-radius: 9999px;
		background: rgba(6, 8, 12, 0.85);
		border: 1px solid rgba(255, 255, 255, 0.16);
		color: #e2e8f0;
	}
	.size-badge.size-micro { border-color: rgba(56, 189, 248, 0.5); color: #7dd3fc; }
	.size-badge.size-small { border-color: rgba(45, 212, 191, 0.5); color: #5eead4; }
	.size-badge.size-medium { border-color: rgba(245, 158, 11, 0.5); color: #fcd34d; }
	.size-badge.size-large { border-color: rgba(251, 146, 60, 0.5); color: #fdba74; }

	.dim-badge {
		font-family: var(--font-mono);
		font-size: 0.65rem;
		padding: 3px 9px;
		border-radius: 9999px;
		background: rgba(6, 8, 12, 0.85);
		border: 1px solid rgba(255, 255, 255, 0.14);
		color: #cbd5e1;
	}

	/* Like Button */
	.like-btn {
		position: absolute;
		top: 10px;
		right: 10px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		background: rgba(6, 8, 12, 0.84);
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 9999px;
		color: #e2e8f0;
		font-size: 0.74rem;
		font-family: var(--font-mono);
		cursor: pointer;
		transition: all 0.2s var(--ease-liquid);
		z-index: 2;
	}
	.like-btn:hover {
		background: rgba(244, 63, 94, 0.2);
		border-color: rgba(244, 63, 94, 0.55);
		color: #ffffff;
	}
	.like-btn.liked {
		background: rgba(244, 63, 94, 0.22);
		border-color: rgba(244, 63, 94, 0.6);
		color: #fda4af;
	}

	.img-hover-hint {
		position: absolute;
		bottom: 10px;
		right: 10px;
		color: var(--text);
		background: rgba(6, 8, 12, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.12);
		padding: 6px;
		border-radius: 9999px;
		opacity: 0;
		transition: opacity 0.2s var(--ease-liquid);
	}
	.card-image-box:hover .img-hover-hint {
		opacity: 1;
	}

	/* Card Body */
	.card-body {
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		flex: 1;
	}

	.card-author-row {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}

	.card-author {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		color: var(--text-muted);
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}

	.my-badge {
		font-family: var(--font-mono);
		font-size: 0.64rem;
		padding: 2px 8px;
		background: rgba(45, 212, 191, 0.13);
		border: 1px solid rgba(45, 212, 191, 0.38);
		color: #99f6e4;
		border-radius: 9999px;
	}

	.featured-badge {
		font-family: var(--font-mono);
		font-size: 0.64rem;
		padding: 2px 8px;
		background: rgba(56, 189, 248, 0.14);
		border: 1px solid rgba(56, 189, 248, 0.4);
		color: #bae6fd;
		border-radius: 9999px;
	}

	.card-title {
		font-family: var(--font-display);
		font-size: 1.12rem;
		font-weight: 600;
		letter-spacing: -0.015em;
		color: var(--text-bright);
		margin: 0;
		line-height: 1.25;
	}

	.card-desc {
		font-size: 0.82rem;
		color: var(--text-muted);
		line-height: 1.5;
		margin: 0;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}

	.card-tag {
		font-family: var(--font-mono);
		font-size: 0.67rem;
		padding: 2px 8px;
		border-radius: 9999px;
		background: rgba(56, 189, 248, 0.08);
		border: 1px solid rgba(56, 189, 248, 0.24);
		color: #bae6fd;
	}

	.card-stats {
		display: flex;
		justify-content: space-between;
		font-size: 0.74rem;
		font-family: var(--font-mono);
		color: var(--text-dim);
		padding-top: 8px;
		border-top: 1px solid rgba(255, 255, 255, 0.065);
		font-variant-numeric: tabular-nums;
	}

	.stat-val {
		color: var(--text);
		margin-left: 4px;
	}

	/* Card Actions */
	.card-actions {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: auto;
		padding-top: 8px;
	}

	.action-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 5px;
		padding: 7px 12px;
		border-radius: 9999px;
		font-size: 0.78rem;
		font-family: var(--font-display);
		font-weight: 600;
		cursor: pointer;
		text-decoration: none;
		transition: all 0.2s var(--ease-liquid);
		background: rgba(255, 255, 255, 0.045);
		border: 1px solid rgba(255, 255, 255, 0.09);
		color: var(--text);
	}
	.action-btn:hover {
		background: rgba(255, 255, 255, 0.1);
		color: #ffffff;
	}
	.action-btn:active {
		transform: scale(0.97);
	}

	.btn-view {
		flex: 1;
		background: rgba(56, 189, 248, 0.14);
		border-color: rgba(56, 189, 248, 0.36);
		color: #e0f2fe;
	}
	.btn-view:hover {
		background: rgba(56, 189, 248, 0.24);
		color: #ffffff;
	}

	.btn-edit {
		flex: 1;
		background: rgba(255, 255, 255, 0.06);
		border-color: rgba(255, 255, 255, 0.12);
		color: #f4f6f8;
	}
	.btn-edit:hover {
		background: rgba(255, 255, 255, 0.12);
		color: #ffffff;
	}

	.btn-publish {
		flex: 1;
		background: linear-gradient(180deg, #0284c7 0%, #1d4ed8 100%);
		border-color: rgba(186, 230, 253, 0.45);
		color: #ffffff;
	}
	.btn-publish:hover {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
		color: #ffffff;
	}

	.btn-icon {
		width: 32px;
		height: 32px;
		padding: 0;
		flex-shrink: 0;
	}

	.btn-del:hover {
		background: rgba(244, 63, 94, 0.2);
		border-color: rgba(244, 63, 94, 0.5);
		color: #fda4af;
	}

	/* Empty States */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		padding: 56px 24px;
		background: rgba(9, 26, 66, 0.44);
		border: 1px solid rgba(147, 213, 255, 0.2);
		border-radius: 24px;
		box-shadow: inset 0 1px 1px rgba(224, 242, 254, 0.22);
		gap: 14px;
		max-width: 620px;
		margin: 36px auto;
	}

	.empty-icon {
		color: var(--accent);
		opacity: 0.75;
	}

	.empty-title {
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-bright);
		margin: 0;
	}

	.empty-desc {
		font-size: 0.88rem;
		color: var(--text-muted);
		line-height: 1.55;
		margin: 0;
	}

	.empty-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		justify-content: center;
		margin-top: 8px;
	}

	.btn-primary-lg,
	.btn-secondary-lg {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 10px 20px;
		border-radius: 9999px;
		font-family: var(--font-display);
		font-size: 0.86rem;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		transition: all 0.2s var(--ease-liquid);
	}
	.btn-primary-lg {
		background: linear-gradient(180deg, #0284c7 0%, #1d4ed8 100%);
		color: #ffffff;
		border: 1px solid rgba(186, 230, 253, 0.45);
	}
	.btn-primary-lg:hover {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
		color: #ffffff;
	}
	.btn-secondary-lg {
		background: rgba(14, 42, 100, 0.42);
		color: var(--text-bright);
		border: 1px solid rgba(147, 213, 255, 0.24);
	}
	.btn-secondary-lg:hover {
		background: rgba(24, 64, 142, 0.56);
	}

	.no-results {
		text-align: center;
		padding: 50px 20px;
		color: var(--text-muted);
	}

	.btn-reset {
		margin-top: 12px;
		padding: 8px 18px;
		background: rgba(56, 189, 248, 0.16);
		border: 1px solid rgba(147, 213, 255, 0.42);
		border-radius: 9999px;
		color: #e0f2fe;
		font-weight: 600;
		cursor: pointer;
	}

	/* Modals — Sapphire Liquid Glass */
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(3, 10, 29, 0.78);
		backdrop-filter: blur(18px) saturate(165%);
		-webkit-backdrop-filter: blur(18px) saturate(165%);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 150;
		padding: 16px;
	}

	.modal-dialog {
		background:
			linear-gradient(180deg, rgba(186, 230, 253, 0.12) 0%, transparent 28%),
			linear-gradient(180deg, rgba(11, 34, 84, 0.64) 0%, rgba(6, 18, 48, 0.78) 100%);
		backdrop-filter: blur(26px) saturate(200%);
		-webkit-backdrop-filter: blur(26px) saturate(200%);
		border: 1px solid rgba(147, 213, 255, 0.28);
		border-radius: 24px;
		width: 100%;
		max-width: 480px;
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 24px;
		box-shadow:
			0 28px 64px -16px rgba(2, 10, 32, 0.92),
			inset 0 1px 1px rgba(224, 242, 254, 0.34);
		color: var(--text);
	}

	.modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.modal-title-row {
		display: flex;
		align-items: center;
		gap: 9px;
	}

	.modal-title-row h3 {
		font-family: var(--font-display);
		font-size: 1.1rem;
		font-weight: 600;
		margin: 0;
		color: #ffffff;
	}

	.modal-close-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		border-radius: 9999px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.08);
		color: var(--text-muted);
		cursor: pointer;
	}
	.modal-close-btn:hover {
		background: rgba(255, 255, 255, 0.12);
		color: #ffffff;
	}

	.modal-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.publish-preview {
		display: flex;
		gap: 12px;
		align-items: center;
		padding: 10px;
		background: rgba(4, 5, 8, 0.72);
		border-radius: 14px;
		border: 1px solid rgba(255, 255, 255, 0.08);
	}

	.publish-thumb {
		width: 64px;
		height: 64px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.publish-info h4 {
		margin: 0 0 4px 0;
		color: #ffffff;
	}
	.publish-info p {
		margin: 0;
		font-size: 0.78rem;
		font-family: var(--font-mono);
		color: var(--text-muted);
	}

	.form-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.form-field label {
		font-size: 0.74rem;
		font-family: var(--font-mono);
		color: var(--text-muted);
		text-transform: uppercase;
	}

	.form-input {
		width: 100%;
		padding: 9px 12px;
		background: rgba(5, 16, 42, 0.65);
		border: 1px solid rgba(147, 213, 255, 0.22);
		border-radius: 12px;
		color: #ffffff;
		font-size: 0.88rem;
	}
	.form-input:focus {
		outline: none;
		border-color: rgba(125, 211, 252, 0.72);
		box-shadow: 0 0 0 3px var(--accent-dim);
	}

	.form-error {
		padding: 8px 12px;
		background: rgba(244, 63, 94, 0.14);
		border: 1px solid rgba(244, 63, 94, 0.4);
		border-radius: 12px;
		font-size: 0.8rem;
		color: #fda4af;
	}

	.modal-hint {
		font-size: 0.8rem;
		color: var(--text-muted);
		line-height: 1.45;
		margin: 0;
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		padding-top: 8px;
	}

	.btn-cancel {
		padding: 8px 16px;
		background: rgba(56, 189, 248, 0.08);
		border: 1px solid rgba(147, 213, 255, 0.22);
		border-radius: 9999px;
		color: var(--text);
		cursor: pointer;
	}
	.btn-cancel:hover {
		background: rgba(56, 189, 248, 0.18);
	}

	.btn-confirm-pub {
		padding: 8px 20px;
		background: linear-gradient(180deg, #0284c7 0%, #1d4ed8 100%);
		border: 1px solid rgba(186, 230, 253, 0.48);
		border-radius: 9999px;
		color: #ffffff;
		font-weight: 600;
		cursor: pointer;
	}
	.btn-confirm-pub:hover:not(:disabled) {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
	}
	.btn-confirm-pub:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.storage-warning-banner {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 14px 18px;
		border-radius: 18px;
		background: rgba(245, 158, 11, 0.1);
		border: 1px solid rgba(245, 158, 11, 0.35);
		color: #fde68a;
		font-size: 0.86rem;
		line-height: 1.5;
	}
	.storage-warning-banner .warn-icon {
		color: #fbbf24;
		flex-shrink: 0;
		margin-top: 2px;
	}
	.storage-warning-banner code {
		padding: 1px 6px;
		border-radius: 6px;
		background: rgba(0, 0, 0, 0.4);
		font-family: var(--font-mono);
		font-size: 0.8rem;
	}

	/* Toast */
	.toast-popup {
		position: fixed;
		bottom: 24px;
		right: 24px;
		padding: 10px 18px;
		background: rgba(11, 34, 84, 0.72);
		backdrop-filter: blur(22px) saturate(195%);
		-webkit-backdrop-filter: blur(22px) saturate(195%);
		border: 1px solid rgba(147, 213, 255, 0.48);
		border-radius: 9999px;
		color: #f0f9ff;
		font-size: 0.84rem;
		font-weight: 500;
		box-shadow:
			0 20px 46px -12px rgba(2, 10, 32, 0.88),
			inset 0 1px 1px rgba(224, 242, 254, 0.32);
		z-index: 200;
		animation: toastSlide 0.25s var(--ease-liquid);
	}

	@keyframes toastSlide {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
