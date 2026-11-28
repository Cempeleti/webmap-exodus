<script lang="ts">
	import configJson from '$root/config.json' with { type: 'json' };
</script>

<footer class="footer">
	<div class="footer-inner">
		<div class="footer-left">
			<span class="footer-brand">{configJson.name}</span>
			<span class="footer-desc">
				Неофициальный каталог шаттлов для сервера
				<a href={configJson.wiki_url} target="_blank" rel="external noopener noreferrer"
					>Exodus: Monolith</a
				>
			</span>
		</div>
		<div class="footer-right">
			<span class="footer-credit">Сделано cempeleti</span>
			<span class="footer-copy">cempeleti &copy; 2026</span>
		</div>
	</div>
</footer>

<style>
	.footer {
		width: 100%;
		border-top: 1px solid rgba(147, 213, 255, 0.15);
		background: rgba(6, 18, 48, 0.46);
		backdrop-filter: blur(22px) saturate(185%);
		-webkit-backdrop-filter: blur(22px) saturate(185%);
		box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.14);
		margin-top: auto;
	}

	.footer-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px;
		padding: 18px 24px;
		max-width: 1600px;
		margin: 0 auto;
	}

	.footer-left {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.footer-brand {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.82rem;
		letter-spacing: -0.01em;
		color: var(--text);
	}

	.footer-desc {
		font-size: 0.76rem;
		color: var(--text-dim);
	}

	.footer-desc a {
		color: var(--accent);
		opacity: 0.85;
	}
	.footer-desc a:hover {
		opacity: 1;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.footer-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 3px;
	}

	.footer-credit {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--text-muted);
		letter-spacing: 0.03em;
	}

	.footer-copy {
		font-size: 0.7rem;
		color: var(--text-dim);
	}
</style>
