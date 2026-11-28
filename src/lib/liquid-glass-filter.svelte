<script lang="ts">
	import { onMount } from 'svelte';

	// Geometric convex-bezel normal map encoded as an inline SVG data URI (no turbulence noise).
	// Red channel encodes horizontal surface normal (X), Green encodes vertical normal (Y).
	// Center region stays neutral rgb(128,128,0) so pill labels remain crisp while rims refract.
	const NORMAL_MAP_SVG = encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 64" preserveAspectRatio="none">` +
			`<defs>` +
			`<linearGradient id="rxL" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgb(255,128,0)"/><stop offset="100%" stop-color="rgb(128,128,0)" stop-opacity="0"/></linearGradient>` +
			`<linearGradient id="rxR" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgb(128,128,0)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(0,128,0)"/></linearGradient>` +
			`<linearGradient id="gyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgb(128,255,0)"/><stop offset="100%" stop-color="rgb(128,128,0)" stop-opacity="0"/></linearGradient>` +
			`<linearGradient id="gyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgb(128,128,0)" stop-opacity="0"/><stop offset="100%" stop-color="rgb(128,0,0)"/></linearGradient>` +
			`</defs>` +
			`<rect width="200" height="64" fill="rgb(128,128,0)"/>` +
			`<rect x="0" y="0" width="28" height="64" fill="url(#rxL)"/>` +
			`<rect x="172" y="0" width="28" height="64" fill="url(#rxR)"/>` +
			`<rect x="0" y="0" width="200" height="16" fill="url(#gyT)" opacity="0.72"/>` +
			`<rect x="0" y="48" width="200" height="16" fill="url(#gyB)" opacity="0.72"/>` +
			`</svg>`
	);

	const NORMAL_MAP_URI = `data:image/svg+xml;utf8,${NORMAL_MAP_SVG}`;

	onMount(() => {
		// Apply SVG backdrop refraction filter strictly on Chromium/Blink engines where
		// backdrop-filter: url(#id) executes natively without dropping backdrop blur.
		const ua = navigator.userAgent;
		const isChromium =
			(/Chrome|Chromium|Edg/.test(ua) && !/Firefox/.test(ua)) || 'chrome' in window;
		if (isChromium) {
			document.documentElement.classList.add('liquid-refraction');
		}
	});
</script>

<svg
	aria-hidden="true"
	class="pointer-events-none fixed h-0 w-0 overflow-hidden"
	width="0"
	height="0"
>
	<defs>
		<filter
			id="liquid-glass-pill-lens"
			x="-10%"
			y="-10%"
			width="120%"
			height="120%"
			color-interpolation-filters="sRGB"
		>
			<feImage
				href={NORMAL_MAP_URI}
				x="0"
				y="0"
				width="100%"
				height="100%"
				preserveAspectRatio="none"
				result="normalMap"
			/>
			<feDisplacementMap
				in="SourceGraphic"
				in2="normalMap"
				scale="14"
				xChannelSelector="R"
				yChannelSelector="G"
				result="refracted"
			/>
			<!-- Subtle chromatic dispersion along refracted glass edges -->
			<feColorMatrix
				in="refracted"
				type="matrix"
				values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
				result="redChan"
			/>
			<feOffset in="redChan" dx="1.1" dy="0" result="redShift" />

			<feColorMatrix
				in="refracted"
				type="matrix"
				values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
				result="greenChan"
			/>

			<feColorMatrix
				in="refracted"
				type="matrix"
				values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
				result="blueChan"
			/>
			<feOffset in="blueChan" dx="-1.1" dy="0" result="blueShift" />

			<feBlend in="redShift" in2="greenChan" mode="screen" result="rg" />
			<feBlend in="rg" in2="blueShift" mode="screen" result="dispersed" />
			<feGaussianBlur in="dispersed" stdDeviation="0.25" />
		</filter>
	</defs>
</svg>
