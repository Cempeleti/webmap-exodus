<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import configJson from '$root/config.json' with { type: 'json' };

	let editorUrl = $state(`${base}/editor/index.html`);

	onMount(() => {
		const searchParams = new URLSearchParams(window.location.search);
		if ([...searchParams.keys()].length > 0) {
			editorUrl = `${base}/editor/index.html?${searchParams.toString()}`;
		}
	});
</script>

<svelte:head>
	<title>Редактор шаттлов (Маппинг) — {configJson.name}</title>
	<meta
		name="description"
		content="Интерактивный редактор и маппинг шаттлов Space Station 14 с поддержкой билда Monolith и экспортом в формате Grid YAML."
	/>
</svelte:head>

<div class="editor-container">
	<iframe
		src={editorUrl}
		title="SS14 Shuttle Map Editor"
		class="editor-frame"
		allow="clipboard-read; clipboard-write; fullscreen"
	></iframe>
</div>

<style>
	.editor-container {
		width: 100%;
		height: calc(100dvh - 80px);
		min-height: 540px;
		margin-top: 12px;
		display: flex;
		flex-direction: column;
		background: #030816;
		border-top: 1px solid rgba(147, 213, 255, 0.16);
		overflow: hidden;
	}

	.editor-frame {
		width: 100%;
		height: 100%;
		border: none;
		outline: none;
		background: #030816;
	}
</style>
