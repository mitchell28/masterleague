<script lang="ts">
	/**
	 * Straight under the hero: the pitch for joining on the left, and a sign-up panel on the right
	 * made as a Master League card, the same as the cards in the hero.
	 */
	import { ArrowRight, Check } from '@lucide/svelte';
	import { reveal } from '$lib/actions/reveal';
	import { seasonName } from '$lib/hall-of-fame';

	let {
		user,
		nextWeek,
		season,
		players,
		champions,
		firstSeason
	}: {
		user: unknown;
		nextWeek: number;
		/** "2026/27" */
		season: string;
		players: number;
		/** How many seasons have a champion on the roll */
		champions: number;
		firstSeason: number;
	} = $props();

	let facts = $derived([
		{ big: 'Free', text: 'to play, every season' },
		{ big: '38', text: 'gameweeks to climb the table' },
		{ big: String(champions), text: `champions since ${seasonName(firstSeason)}` }
	]);

	const perks = [
		'Straight into the main league',
		'Private groups for your mates',
		'Scores save as you pick them',
		'Reminders before each deadline'
	];
</script>

<section class="join" aria-labelledby="join-title">
	<div class="ml-frame inner">
		<div class="pitch">
			<h2 id="join-title" class="title" use:reveal>
				<span>Your name.</span>
				<span class="accent">On the roll.</span>
			</h2>
			<p class="lede" use:reveal={80}>
				Join free and you're in the main league for {season} straight away. Call every score,
				climb the table, and finish top to join the Hall of Fame.
			</p>
			<dl class="facts" use:reveal={160}>
				{#each facts as f (f.text)}
					<div>
						<dt class="display">{f.big}</dt>
						<dd>{f.text}</dd>
					</div>
				{/each}
			</dl>
		</div>

		<div class="panel-wrap" use:reveal={120}>
			<div class="panel">
				<div class="panel-in">
					<div class="panel-top">
						<img src="/logo/masterleague.svg" alt="Master League" width="96" height="45" />
						<span class="open"><span class="dot" aria-hidden="true"></span>Gameweek {nextWeek} open</span>
					</div>

					{#if user}
						<h3 class="panel-title">You're in</h3>
						<p class="panel-text">Gameweek {nextWeek} is open. Get your scores in before kick-off.</p>
						<div class="panel-actions">
							<a href="/predictions" class="btn btn-mint focusable">
								Make your predictions
								<ArrowRight class="size-5" />
							</a>
							<a href="/leaderboard" class="btn btn-dark focusable">See the table</a>
						</div>
					{:else}
						<h3 class="panel-title">Create your account</h3>
						<p class="panel-text">
							It's free. You'll be making picks for gameweek {nextWeek} in a couple of minutes.
						</p>
						<ul class="perks">
							{#each perks as p (p)}
								<li><Check class="size-5 perk-check" />{p}</li>
							{/each}
						</ul>
						<div class="panel-actions">
							<a href="/auth/signup" class="btn btn-mint focusable">
								Sign up free
								<ArrowRight class="size-5" />
							</a>
							<p class="have">
								Already playing?
								<a href="/auth/login" class="login focusable">Log in</a>
							</p>
						</div>
					{/if}

					{#if players > 0}
						<p class="panel-foot">{players} players are in for {season}</p>
					{/if}
				</div>
			</div>
		</div>
	</div>
</section>

<style>
	.join {
		position: relative;
		background: #070c18;
		padding-block: clamp(72px, 9vw, 136px);
	}

	.inner {
		display: grid;
		gap: 56px;
		align-items: center;
	}

	@media (min-width: 1024px) {
		.inner {
			grid-template-columns: minmax(0, 1fr) 460px;
			gap: 96px;
		}
	}

	/* ---------- The pitch ---------- */

	.title {
		display: flex;
		flex-direction: column;
		font-size: clamp(38px, 4.4vw, 68px);
		line-height: 0.95;
	}

	.accent {
		color: var(--ml-mint);
	}

	.lede {
		margin-top: 24px;
		max-width: 44ch;
		font-size: clamp(18px, 1.4vw, 20px);
		line-height: 1.55;
		color: var(--ml-soft);
	}

	.facts {
		margin-top: 48px;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
		max-width: 620px;
	}

	.facts div {
		display: flex;
		flex-direction: column;
		gap: 8px;
		background: #0c1323;
		padding: 20px 18px;
		clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%);
	}

	.facts dt {
		font-size: clamp(34px, 3.4vw, 52px);
		line-height: 1;
		color: var(--ml-mint);
	}

	.facts dd {
		font-size: 15px;
		font-weight: 600;
		line-height: 1.35;
		color: var(--ml-soft);
	}

	@media (max-width: 479px) {
		.facts {
			grid-template-columns: 1fr;
		}

		.facts div {
			flex-direction: row;
			align-items: baseline;
			gap: 14px;
		}
	}

	/* ---------- The sign-up card ---------- */

	.panel-wrap {
		filter: drop-shadow(0 30px 50px rgba(0, 0, 0, 0.5));
	}

	.panel {
		padding: 3px;
		background: var(--ml-mint);
		clip-path: polygon(0 0, calc(100% - 32px) 0, 100% 32px, 100% 100%, 32px 100%, 0 calc(100% - 32px));
	}

	.panel-in {
		display: flex;
		flex-direction: column;
		padding: clamp(24px, 3vw, 36px);
		/* Mown stripes, like the hero's cards */
		background: repeating-linear-gradient(90deg, #0c1528 0 28px, #0f1a31 28px 56px);
		clip-path: polygon(0 0, calc(100% - 30px) 0, 100% 30px, 100% 100%, 30px 100%, 0 calc(100% - 30px));
	}

	.panel-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding-right: 16px;
	}

	.panel-top img {
		width: 96px;
		height: auto;
	}

	.open {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		font-weight: 700;
		color: var(--ml-mint);
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 999px;
		background: var(--ml-mint);
		animation: pulse 1800ms ease-out infinite;
	}

	@keyframes pulse {
		0% {
			box-shadow: 0 0 0 0 rgba(49, 255, 154, 0.55);
		}
		100% {
			box-shadow: 0 0 0 10px rgba(49, 255, 154, 0);
		}
	}

	.panel-title {
		margin-top: 32px;
		font-size: clamp(30px, 2.6vw, 38px);
	}

	.panel-text {
		margin-top: 12px;
		font-size: 17px;
		line-height: 1.5;
		color: var(--ml-soft);
	}

	.perks {
		margin-top: 22px;
		display: grid;
		gap: 10px;
	}

	.perks li {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 16px;
		font-weight: 600;
	}

	.perks :global(.perk-check) {
		flex: none;
		color: var(--ml-mint);
	}

	.panel-actions {
		margin-top: 28px;
		display: grid;
		gap: 12px;
	}

	.btn {
		display: inline-flex;
		min-height: 58px;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding-inline: 28px;
		font-size: 18px;
		font-weight: 700;
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%);
		transition:
			background-color 160ms ease,
			color 160ms ease,
			transform 160ms var(--ml-ease);
	}

	.btn:active {
		transform: scale(0.97);
	}

	.btn :global(svg) {
		transition: transform 160ms var(--ml-ease);
	}

	.btn:hover :global(svg) {
		transform: translateX(3px);
	}

	.btn-mint {
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.btn-mint:hover {
		background: #fff;
	}

	.btn-dark {
		background: rgba(255, 255, 255, 0.08);
		color: #fff;
	}

	.btn-dark:hover {
		background: #fff;
		color: #070c18;
	}

	.have {
		text-align: center;
		font-size: 16px;
		color: var(--ml-soft);
	}

	.login {
		margin-left: 4px;
		font-weight: 700;
		color: var(--ml-mint);
	}

	.login:hover {
		color: #fff;
	}

	.panel-foot {
		margin-top: 24px;
		background: rgba(255, 255, 255, 0.06);
		padding: 10px 14px;
		text-align: center;
		font-size: 15px;
		font-weight: 600;
		color: var(--ml-soft);
	}

	@media (prefers-reduced-motion: reduce) {
		.dot {
			animation: none;
		}

		.btn,
		.btn :global(svg) {
			transition: none;
		}
	}
</style>
