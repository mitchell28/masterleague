<script lang="ts">
	/** The public pages' footer (landing, Hall of Fame). Sits inside an .ml wrapper ($lib/styles/app-look.css). */
	import { page } from '$app/state';
	import { rollOfHonour } from '$lib/hall-of-fame';

	let user = $derived(page.data.user);
	const firstSeason = rollOfHonour[rollOfHonour.length - 1].year;
	const year = new Date().getFullYear();
</script>

<footer class="footer">
	<div class="ml-frame footer-inner">
		<div class="footer-brand">
			<img src="/logo/masterleague.svg" alt="Master League" width="140" height="56" />
			<p class="ml-soft">Premier League score predictions among friends since {firstSeason}.</p>
		</div>
		<nav class="footer-links" aria-label="Footer">
			<div>
				<h2 class="footer-head">Play</h2>
				<a href="/predictions">Predictions</a>
				<a href="/leaderboard">Leaderboard</a>
				<a href="/groups">Groups</a>
			</div>
			<div>
				<h2 class="footer-head">League</h2>
				<a href="/hall-of-fame">Hall of Fame</a>
				<a href="/standings">Premier League table</a>
				<a href="/blog">Blog</a>
			</div>
			<div>
				<h2 class="footer-head">Account</h2>
				{#if user}
					<a href="/predictions/history">Your history</a>
				{:else}
					<a href="/auth/signup">Sign up</a>
					<a href="/auth/login">Log in</a>
				{/if}
			</div>
		</nav>
	</div>
	<div class="ml-frame footer-base">
		<p>© {firstSeason}–{year} Master League</p>
		<p class="footer-legal"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
	</div>
</footer>

<style>

	.footer {
		background: #05080f;
		padding-top: 72px;
		padding-bottom: 120px;
	}

	@media (min-width: 768px) {
		.footer {
			padding-bottom: 40px;
		}
	}

	.footer-inner {
		display: grid;
		gap: 48px;
	}

	@media (min-width: 900px) {
		.footer-inner {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
		}
	}

	.footer-brand img {
		height: 56px;
		width: auto;
	}

	.footer-brand p {
		margin-top: 18px;
		max-width: 32ch;
		font-size: 16px;
	}

	.footer-links {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px;
	}

	:global(.ml) .footer-head {
		margin-bottom: 14px;
		font-size: 15px;
		letter-spacing: 0.02em;
		color: var(--ml-soft);
	}

	.footer-links a {
		display: block;
		padding-block: 6px;
		font-size: 16px;
		color: #fff;
	}

	.footer-links a:hover {
		color: var(--ml-mint);
	}

	.footer-base {
		margin-top: 56px;
		padding-top: 24px;
		box-shadow: inset 0 1px 0 var(--ml-divider);
		font-size: 14px;
		color: var(--ml-faint);
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 24px;
	}

	.footer-legal a {
		color: var(--ml-soft);
	}

	.footer-legal a:hover {
		color: var(--ml-text);
	}
</style>
