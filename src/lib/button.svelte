<script lang="ts">
	interface Props {
		text: string;
		className?: string;
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
		disabled?: boolean;
		type?: 'button' | 'submit' | 'reset';
		onClick?: (event: MouseEvent) => void;
	}

	let {
		text,
		className = '',
		variant = 'primary',
		disabled = false,
		type = 'button',
		onClick
	}: Props = $props();
</script>

<button class="btn btn-{variant} {className}" {disabled} {type} onclick={onClick}>
	{text}
</button>

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.84rem;
		letter-spacing: -0.01em;
		padding: 9px 18px;
		border-radius: 9999px;
		border: 1px solid transparent;
		cursor: pointer;
		outline: none;
		transition:
			background 0.2s var(--ease-liquid),
			color 0.2s var(--ease-liquid),
			border-color 0.2s var(--ease-liquid),
			box-shadow 0.2s var(--ease-liquid),
			transform 0.16s var(--ease-liquid);
		white-space: nowrap;
		user-select: none;
	}

	.btn:active:not(:disabled) {
		transform: scale(0.98);
	}

	.btn:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	/* Primary: Glossy Sapphire Cobalt Liquid Pill */
	.btn-primary {
		background: linear-gradient(180deg, #0284c7 0%, #1d4ed8 100%);
		color: #ffffff;
		border-color: rgba(186, 230, 253, 0.45);
		box-shadow:
			inset 0 1px 1px rgba(224, 242, 254, 0.52),
			0 10px 26px -8px rgba(37, 99, 235, 0.62);
	}
	.btn-primary:hover:not(:disabled) {
		background: linear-gradient(180deg, #0ea5e9 0%, #2563eb 100%);
		border-color: rgba(224, 242, 254, 0.72);
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.65),
			0 12px 30px -8px rgba(56, 189, 248, 0.68);
	}

	/* Secondary: Translucent Blue Glass */
	.btn-secondary {
		background: rgba(14, 42, 100, 0.42);
		color: var(--text);
		border-color: rgba(147, 213, 255, 0.24);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.2);
	}
	.btn-secondary:hover:not(:disabled) {
		background: rgba(24, 64, 142, 0.54);
		border-color: rgba(147, 213, 255, 0.42);
		color: #ffffff;
	}

	/* Ghost */
	.btn-ghost {
		background: rgba(56, 189, 248, 0.08);
		color: var(--text-muted);
		border-color: rgba(147, 213, 255, 0.16);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.12);
	}
	.btn-ghost:hover:not(:disabled) {
		background: rgba(56, 189, 248, 0.18);
		color: #ffffff;
		border-color: rgba(147, 213, 255, 0.32);
	}

	/* Danger */
	.btn-danger {
		background: rgba(244, 63, 94, 0.14);
		color: #fda4af;
		border-color: rgba(244, 63, 94, 0.35);
	}
	.btn-danger:hover:not(:disabled) {
		background: rgba(244, 63, 94, 0.24);
		border-color: rgba(244, 63, 94, 0.6);
		color: #ffe4e6;
	}
</style>
