<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { liquidSheen } from '$lib/liquidSheen';
	import configJson from '$root/config.json' with { type: 'json' };

	const currentPath = $derived(page.url.pathname);

	function isActiveRoute(route: '/' | '/editor' | '/gallery' | '/admin'): boolean {
		const target = resolve(route);
		if (route === '/') {
			return currentPath === target || currentPath === `${target}/` || currentPath.startsWith(resolve('/shuttle'));
		}
		return currentPath === target || currentPath.startsWith(`${target}/`);
	}
</script>

<header class="header-shell no-select">
	<div class="header-island liquid-glass-pill" use:liquidSheen>
		<!-- Logo / Brand -->
		<a href={resolve('/')} class="brand" aria-label="Exodus Webmap - Главная">
			<div class="brand-icon">
				<img src={asset('/icon-32x32.png')} alt="" aria-hidden="true" />
			</div>
			<div class="brand-text">
				<span class="brand-name">{configJson.name.split(' - ')[0]}</span>
				<span class="brand-sub">WEBMAP <span class="brand-version">v2</span></span>
			</div>
		</a>

		<!-- Navigation -->
		<nav class="nav" aria-label="Основная навигация">
			<a href={resolve('/')} class="nav-link" class:active={isActiveRoute('/')}>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<rect x="3" y="3" width="7" height="7" rx="1.5" />
					<rect x="14" y="3" width="7" height="7" rx="1.5" />
					<rect x="14" y="14" width="7" height="7" rx="1.5" />
					<rect x="3" y="14" width="7" height="7" rx="1.5" />
				</svg>
				<span>Каталог</span>
			</a>
			<a href={resolve('/editor')} class="nav-link" class:active={isActiveRoute('/editor')}>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
				</svg>
				<span>Редактор</span>
			</a>
			<a href={resolve('/gallery')} class="nav-link" class:active={isActiveRoute('/gallery')}>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<rect x="3" y="3" width="18" height="18" rx="3" />
					<circle cx="8.5" cy="8.5" r="1.5" />
					<path d="m21 15-5-5L5 21" />
				</svg>
				<span>Галерея</span>
			</a>
			<a href={resolve('/admin')} class="nav-link" class:active={isActiveRoute('/admin')}>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
				</svg>
				<span>Админ</span>
			</a>
			<a
				href={configJson.wiki_url}
				class="nav-link nav-ext"
				target="_blank"
				rel="external noopener noreferrer"
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M12 2L2 7l10 5 10-5-10-5z" />
					<path d="M2 17l10 5 10-5" />
					<path d="M2 12l10 5 10-5" />
				</svg>
				<span>WIKI</span>
				<svg
					width="10"
					height="10"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
					class="ext-icon"
				>
					<path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
					<polyline points="15 3 21 3 21 9" />
					<line x1="10" y1="14" x2="21" y2="3" />
				</svg>
			</a>
		</nav>
	</div>
</header>

<style>
	.header-shell {
		position: sticky;
		top: 12px;
		z-index: 100;
		width: 100%;
		padding: 0 12px;
		pointer-events: none;
	}

	@media (min-width: 768px) {
		.header-shell {
			padding: 0 24px;
		}
	}

	.header-island {
		pointer-events: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		max-width: 1552px;
		min-height: 56px;
		margin: 0 auto;
		padding: 6px 10px 6px 12px;
	}

	/* Brand */
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		flex-shrink: 0;
		padding: 2px 6px 2px 2px;
		border-radius: 9999px;
		transition: opacity 0.2s var(--ease-liquid);
	}

	.brand-icon {
		width: 34px;
		height: 34px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid rgba(147, 213, 255, 0.28);
		border-radius: 9999px;
		background: rgba(56, 189, 248, 0.14);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.35),
			0 4px 12px -4px rgba(56, 189, 248, 0.35);
		padding: 5px;
		flex-shrink: 0;
		transition:
			border-color 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid);
	}
	.brand:hover .brand-icon {
		border-color: rgba(186, 230, 253, 0.6);
		background: rgba(56, 189, 248, 0.24);
	}

	.brand-icon img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		line-height: 1;
	}

	.brand-name {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 0.96rem;
		letter-spacing: -0.02em;
		color: var(--text);
		white-space: nowrap;
		transition: color 0.2s var(--ease-liquid);
	}
	.brand:hover .brand-name {
		color: #ffffff;
	}

	.brand-sub {
		font-family: var(--font-mono);
		font-size: 0.58rem;
		letter-spacing: 0.14em;
		color: var(--text-dim);
		text-transform: uppercase;
		white-space: nowrap;
	}
	.brand-version {
		color: var(--accent);
	}

	/* Nav */
	.nav {
		display: flex;
		align-items: center;
		gap: 4px;
		overflow-x: auto;
		scrollbar-width: none;
		padding: 2px 0;
	}
	.nav::-webkit-scrollbar {
		display: none;
	}

	.nav-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 7px 14px;
		font-family: var(--font-display);
		font-size: 0.82rem;
		font-weight: 500;
		letter-spacing: -0.01em;
		color: var(--text-muted);
		text-decoration: none;
		border-radius: 9999px;
		border: 1px solid transparent;
		white-space: nowrap;
		flex-shrink: 0;
		transition:
			color 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid),
			background 0.2s var(--ease-liquid),
			transform 0.15s var(--ease-liquid);
	}

	.nav-link:hover {
		color: #ffffff;
		border-color: rgba(147, 213, 255, 0.26);
		background: rgba(56, 189, 248, 0.12);
	}

	.nav-link:active {
		transform: scale(0.97);
	}

	.nav-link.active {
		color: #ffffff;
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.28) 100%);
		border-color: rgba(186, 230, 253, 0.48);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.42),
			0 6px 18px -6px rgba(56, 189, 248, 0.45);
	}

	.ext-icon {
		opacity: 0.55;
	}

	@media (max-width: 639px) {
		.brand-text {
			display: none;
		}
		.nav-link {
			padding: 6px 11px;
			font-size: 0.78rem;
		}
	}
</style>
