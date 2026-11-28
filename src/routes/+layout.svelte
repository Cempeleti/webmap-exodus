<script lang="ts">
	import '@fontsource/geist-sans/400.css';
	import '@fontsource/geist-sans/500.css';
	import '@fontsource/geist-sans/600.css';
	import '@fontsource/geist-sans/700.css';
	import '@fontsource/geist-mono/400.css';
	import '@fontsource/geist-mono/500.css';
	import '@fontsource/geist-mono/600.css';
	import './layout.css';
	import favicon from '$lib/assets/favicon.png';
	import Header from '$lib/header.svelte';
	import LiquidGlassFilter from '$lib/liquid-glass-filter.svelte';
	import configJson from '$root/config.json' with { type: 'json' };
	import Footer from '../lib/footer.svelte';
	import { fetchCatalogPublicState, type SiteSettings } from '$lib';
	import { onMount } from 'svelte';

	let { children } = $props();
	let siteSettings = $state<SiteSettings>({ bannerText: '', bannerType: 'info' });

	onMount(() => {
		const refresh = (force = false) => {
			fetchCatalogPublicState(force).then((st) => {
				if (st.siteSettings) siteSettings = st.siteSettings;
			});
		};
		refresh(false);
		const onUpdate = () => refresh(true);
		window.addEventListener('webmap:catalog_updated', onUpdate);
		return () => window.removeEventListener('webmap:catalog_updated', onUpdate);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{configJson.name}</title>
</svelte:head>

<div class="flex h-full min-h-fit w-full flex-1 flex-col">
	<LiquidGlassFilter />
	<Header />
	{#if siteSettings.bannerText}
		<div class="site-banner mx-auto mt-3 w-[min(calc(100%-24px),1560px)] rounded-full border px-4 py-2 text-center text-xs font-medium tracking-wide backdrop-blur-xl"
			style={siteSettings.bannerType === 'warning'
				? 'background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.35); color: #fde68a;'
				: siteSettings.bannerType === 'success'
					? 'background: rgba(45, 212, 191, 0.12); border-color: rgba(45, 212, 191, 0.35); color: #99f6e4;'
					: 'background: rgba(56, 189, 248, 0.11); border-color: rgba(56, 189, 248, 0.32); color: #bae6fd;'}
		>
			{siteSettings.bannerText}
		</div>
	{/if}
	<main class="flex flex-1 flex-col">
		{@render children()}
	</main>
	<Footer />
</div>
