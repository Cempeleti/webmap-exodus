<script lang="ts">
	import { formatPrice, shuttleConfig, shuttleGroupColors, type Shuttle } from '$lib';
	import { liquidSheen } from '$lib/liquidSheen';
	import { asset, resolve } from '$app/paths';

	interface Props {
		shuttle: Shuttle;
	}

	let { shuttle }: Props = $props();
	let borderColor = $derived(shuttleGroupColors[shuttle.group] ?? '#38BDF8');
	let resolvedImgSrc = $derived(
		shuttle.image.startsWith('data:') ||
			shuttle.image.startsWith('http://') ||
			shuttle.image.startsWith('https://') ||
			shuttle.image.startsWith('/api/')
			? shuttle.image
			: asset(shuttle.image as `/${string}`)
	);
</script>

<a
	class="shuttle-card-shell"
	style="--faction-color: {borderColor}"
	href={resolve(`/shuttle?id=${shuttle.id}`)}
	aria-label="{shuttle.name} - {shuttleConfig.shipyard[shuttle.group]}"
	use:liquidSheen
>
	<div class="shuttle-card-core">
		<!-- Image area -->
		<div class="card-image">
			<img src={resolvedImgSrc} alt={shuttle.name} loading="lazy" />
			<span class="faction-badge" aria-label="Верфь: {shuttleConfig.shipyard[shuttle.group]}">
				{shuttleConfig.shipyard[shuttle.group]}
			</span>
		</div>

		<!-- Info area -->
		<div class="card-info">
			<div class="card-title-row">
				<span class="card-name">{shuttle.name}</span>
				<div class="card-badges">
					{#if shuttle.voucher}
						<span class="voucher-badge" title="Покупка только по ваучеру">Ваучер</span>
					{/if}
					{#if shuttle.hullClass}
						<span class="hull-badge"
							>{shuttleConfig.hullClasses[shuttle.hullClass] ?? shuttle.hullClass}</span
						>
					{/if}
				</div>
			</div>

			{#if shuttle.classes.length > 0}
				<div class="card-classes">
					{#each shuttle.classes.slice(0, 3) as cls (cls)}
						<span class="class-badge"
							>{shuttleConfig.classes[cls] ??
								(shuttleConfig.hullClasses as Record<string, string>)[cls] ??
								cls}</span
						>
					{/each}
					{#if shuttle.classes.length > 3}
						<span class="class-badge">+{shuttle.classes.length - 3}</span>
					{/if}
				</div>
			{/if}

			<div class="card-footer">
				{#if shuttle.voucher}
					<div class="price-voucher-wrap">
						<span class="price-voucher-tag">
							<svg
								width="12"
								height="12"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
							</svg>
							По ваучеру
						</span>
						{#if shuttle.price > 0}
							<span class="price-appraisal">Оценка: {formatPrice(shuttle.price)} кред.</span>
						{/if}
					</div>
				{:else if shuttle.price > 0}
					<span class="price-display">
						<span class="price-dot" aria-hidden="true"></span>
						{formatPrice(shuttle.price)} кред.
					</span>
				{:else}
					<span class="price-free">Не продаётся</span>
				{/if}
				<span class="card-arrow-circle" aria-hidden="true">
					<svg
						width="13"
						height="13"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M5 12h14" />
						<path d="m12 5 7 7-7 7" />
					</svg>
				</span>
			</div>
		</div>
	</div>
</a>

<style>
	/* Double-Bezel Outer Tray with Icy-Blue Optical Fresnel Rim */
	.shuttle-card-shell {
		display: flex;
		min-width: 0;
		padding: 5px;
		border-radius: 22px;
		background:
			radial-gradient(
				280px circle at var(--gx, -999px) var(--gy, -999px),
				color-mix(in srgb, var(--faction-color, var(--accent)) 22%, rgba(125, 211, 252, 0.24)) 0%,
				rgba(56, 189, 248, 0.08) 42%,
				transparent 74%
			),
			linear-gradient(
				160deg,
				rgba(186, 230, 253, 0.16) 0%,
				rgba(56, 189, 248, 0.06) 46%,
				rgba(15, 45, 110, 0.12) 100%
			);
		border: 1px solid rgba(147, 213, 255, 0.2);
		box-shadow:
			0 22px 50px -14px rgba(2, 10, 32, 0.86),
			0 0 24px -12px rgba(37, 99, 235, 0.28),
			inset 0 1px 1px rgba(224, 242, 254, 0.34),
			inset 0 -1px 2px rgba(3, 12, 36, 0.55);
		text-decoration: none;
		cursor: pointer;
		transition:
			border-color 0.25s var(--ease-liquid),
			transform 0.25s var(--ease-liquid),
			box-shadow 0.25s var(--ease-liquid);
		position: relative;
	}

	.shuttle-card-shell::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 1px;
		background: linear-gradient(
			135deg,
			rgba(224, 242, 254, 0.58) 0%,
			rgba(125, 211, 252, 0.2) 26%,
			rgba(56, 189, 248, 0.04) 56%,
			color-mix(in srgb, var(--faction-color, var(--accent)) 45%, rgba(186, 230, 253, 0.42)) 100%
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

	.shuttle-card-shell:hover {
		border-color: color-mix(in srgb, var(--faction-color, var(--accent)) 50%, rgba(186, 230, 253, 0.35));
		transform: translateY(-3px);
		box-shadow:
			0 26px 58px -14px rgba(2, 10, 32, 0.92),
			0 0 32px -10px color-mix(in srgb, var(--faction-color, var(--accent)) 35%, rgba(56, 189, 248, 0.35)),
			inset 0 1px 1px rgba(224, 242, 254, 0.44);
	}

	.shuttle-card-shell:active {
		transform: translateY(-1px) scale(0.985);
	}

	/* Double-Bezel Inner Sapphire Glass Core */
	.shuttle-card-core {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 0;
		border-radius: 17px;
		background:
			linear-gradient(
				180deg,
				rgba(186, 230, 253, 0.09) 0%,
				rgba(56, 189, 248, 0.02) 24%,
				transparent 52%
			),
			linear-gradient(
				180deg,
				rgba(10, 30, 74, 0.5) 0%,
				rgba(6, 18, 48, 0.62) 100%
			);
		border: 1px solid rgba(147, 213, 255, 0.15);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.28),
			inset 0 -1px 2px rgba(2, 10, 30, 0.55);
		overflow: hidden;
	}

	/* Image */
	.card-image {
		width: 100%;
		aspect-ratio: 4 / 3;
		display: flex;
		align-items: center;
		justify-content: center;
		background:
			radial-gradient(
				circle at 50% 50%,
				color-mix(in srgb, var(--faction-color, var(--accent)) 14%, rgba(56, 189, 248, 0.09)) 0%,
				rgba(3, 10, 28, 0.88) 76%
			);
		overflow: hidden;
		position: relative;
		border-bottom: 1px solid rgba(147, 213, 255, 0.14);
	}

	.card-image img {
		max-height: 100%;
		max-width: 100%;
		width: auto;
		height: auto;
		object-fit: contain;
		padding: 14px;
		transition: transform 0.35s var(--ease-liquid);
	}
	.shuttle-card-shell:hover .card-image img {
		transform: scale(1.045);
	}

	/* Faction badge */
	.faction-badge {
		position: absolute;
		top: 10px;
		right: 10px;
		font-family: var(--font-mono);
		font-size: 0.6rem;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--faction-color, var(--accent));
		background: color-mix(in srgb, var(--faction-color, var(--accent)) 14%, rgba(5, 16, 44, 0.78));
		border: 1px solid color-mix(in srgb, var(--faction-color, var(--accent)) 42%, rgba(147, 213, 255, 0.2));
		padding: 4px 10px;
		border-radius: 9999px;
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.22);
	}

	/* Info section */
	.card-info {
		display: flex;
		flex-direction: column;
		gap: 9px;
		padding: 14px;
		flex: 1;
	}

	.card-title-row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 8px;
	}

	.card-badges {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}

	.voucher-badge {
		font-family: var(--font-mono);
		font-size: 0.62rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 3px 8px;
		border-radius: 9999px;
		background: rgba(245, 158, 11, 0.14);
		color: #fbbf24;
		border: 1px solid rgba(245, 158, 11, 0.38);
		white-space: nowrap;
	}

	.card-name {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1.02rem;
		letter-spacing: -0.015em;
		color: var(--text);
		line-height: 1.2;
		transition: color 0.2s var(--ease-liquid);
	}
	.shuttle-card-shell:hover .card-name {
		color: #ffffff;
	}

	.card-classes {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}

	.card-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: auto;
		padding-top: 10px;
		border-top: 1px solid rgba(147, 213, 255, 0.14);
	}

	.price-voucher-wrap {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.price-voucher-tag {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 600;
		color: #fbbf24;
		letter-spacing: 0.02em;
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}

	.price-appraisal {
		font-family: var(--font-mono);
		font-size: 0.65rem;
		color: var(--text-dim);
		font-variant-numeric: tabular-nums;
	}

	.price-display {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.price-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: var(--accent);
		box-shadow: 0 0 8px rgba(56, 189, 248, 0.6);
	}

	.price-free {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--text-dim);
		letter-spacing: 0.04em;
	}

	.card-arrow-circle {
		width: 26px;
		height: 26px;
		border-radius: 9999px;
		background: rgba(56, 189, 248, 0.1);
		border: 1px solid rgba(147, 213, 255, 0.22);
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--text-muted);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.16);
		transition:
			background 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid),
			transform 0.2s var(--ease-liquid);
	}

	.shuttle-card-shell:hover .card-arrow-circle {
		background: linear-gradient(180deg, rgba(56, 189, 248, 0.35) 0%, rgba(37, 99, 235, 0.3) 100%);
		border-color: rgba(186, 230, 253, 0.55);
		color: #ffffff;
		transform: translateX(2px);
	}
</style>
