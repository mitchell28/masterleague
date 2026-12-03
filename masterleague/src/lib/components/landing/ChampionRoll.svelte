<script lang="ts">
	/**
	 * The landing page's champions: the latest winners dealt out as Master League cards, the same
	 * cards as the hero's. The reigning champion's card is solid mint and sits on top; each other
	 * card names the season and which title it was for that player.
	 */
	import { ArrowRight, Crown } from '@lucide/svelte';
	import { reveal } from '$lib/actions/reveal';
	import { seasonName, type Legend, type SeasonWinner } from '$lib/hall-of-fame';

	let {
		roll,
		legends
	}: {
		/** Every champion, newest first */
		roll: SeasonWinner[];
		legends: Legend[];
	} = $props();

	let champion = $derived(roll[0]);
	let leader = $derived(legends[0]);
	let firstSeason = $derived(roll[roll.length - 1].year);

	/** "1st", "2nd", "8th" */
	function ordinal(n: number) {
		const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
		return `${n}${end}`;
	}

	function titleCase(name: string) {
		return name.charAt(0) + name.slice(1).toLowerCase();
	}

	let lede = $derived(
		[
			`${titleCase(champion.name)} won ${seasonName(champion.year)}.`,
			leader && leader.name !== champion.name
				? `${titleCase(leader.name)} still leads the all-time count with ${leader.wins} titles.`
				: '',
			`Every winner since ${seasonName(firstSeason)} is in the Hall of Fame.`
		]
			.filter(Boolean)
			.join(' ')
	);

	// The six latest seasons, each with which title it was for its winner
	let cards = $derived(
		roll.slice(0, 6).map((w) => ({
			...w,
			nth: roll.filter((r) => r.name === w.name && r.year <= w.year).length
		}))
	);

	// A gentle fan: alternating tilts, a little higher towards the middle
	const tilts = [-4, 3, -2, 4, -3, 5];
	const drops = [0, 18, 8, 22, 6, 26];
</script>

<section class="champions" aria-labelledby="champions-title">
	<div class="ml-frame">
		<div class="head">
			<h2 id="champions-title" class="title" use:reveal>
				<span>Every season.</span>
				<span class="accent">One champion.</span>
			</h2>
			<div class="side" use:reveal={80}>
				<p class="lede">{lede}</p>
				<a href="/hall-of-fame" class="btn focusable">
					See all {roll.length} champions
					<ArrowRight class="size-5" />
				</a>
			</div>
		</div>
	</div>

	<ol class="hand" aria-label="Recent champions">
		{#each cards as c, i (c.year)}
			<li
				class="deal"
				class:reigning={i === 0}
				style="--r: {tilts[i]}deg; --drop: {drops[i]}px; --i: {i}"
				use:reveal={i * 70}
			>
				<div class="mlcard">
					<div class="mlcard-in">
						<div class="mc-top">
							<img class="mc-logo" src="/logo/masterleague.svg" alt="" width="64" height="30" />
							<span class="mc-season tabular">{seasonName(c.year)}</span>
						</div>
						<span class="mc-badge" aria-hidden="true">
							{#if i === 0}
								<Crown class="size-7" />
							{:else}
								<span class="display tabular">{c.nth}</span>
							{/if}
						</span>
						<p class="mc-name display">{c.name}</p>
						<p class="mc-note">
							{i === 0 ? 'Reigning champion' : `${ordinal(c.nth)} title`}
						</p>
						<div class="mc-foot">
							<span>Champion</span>
							<span class="tabular">{seasonName(c.year)}</span>
						</div>
					</div>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.champions {
		position: relative;
		overflow: hidden;
		background: #080d19;
		padding-block: clamp(80px, 9vw, 136px);
	}

	/* ---------- Heading ---------- */

	.head {
		display: grid;
		gap: 28px;
		align-items: end;
	}

	@media (min-width: 1024px) {
		.head {
			grid-template-columns: minmax(0, 1fr) minmax(0, 440px);
			gap: 64px;
		}
	}

	.title {
		display: flex;
		flex-direction: column;
		font-size: clamp(32px, 4.2vw, 64px);
		line-height: 0.95;
	}

	.title span {
		white-space: nowrap;
	}

	.accent {
		color: var(--ml-mint);
	}

	.lede {
		font-size: clamp(17px, 1.3vw, 19px);
		line-height: 1.55;
		color: var(--ml-soft);
	}

	.btn {
		margin-top: 24px;
		display: inline-flex;
		min-height: 56px;
		align-items: center;
		gap: 10px;
		background: var(--ml-mint);
		padding-inline: 28px;
		font-size: 17px;
		font-weight: 700;
		color: var(--ml-mint-ink);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%);
		transition:
			background-color 160ms ease,
			transform 160ms var(--ml-ease);
	}

	.btn:hover {
		background: #fff;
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

	/* ---------- The hand of cards ---------- */

	/* Phone and tablet: a row that scrolls sideways, cards upright */
	.hand {
		display: flex;
		gap: 14px;
		margin-top: 48px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		padding: 12px clamp(20px, 4vw, 40px) 24px;
		font-size: 13px;
	}

	.hand::-webkit-scrollbar {
		display: none;
	}

	.deal {
		flex: none;
		scroll-snap-align: center;
		filter: drop-shadow(0 18px 28px rgba(0, 0, 0, 0.45));
	}

	/* Desktop: dealt across the width in a loose fan, overlapping */
	@media (min-width: 1024px) {
		.hand {
			justify-content: center;
			gap: 0;
			overflow: visible;
			margin-top: 72px;
			padding: 0 0 32px;
			font-size: clamp(13px, 1.05vw, 16px);
		}

		.deal {
			margin-left: -1.6em;
			rotate: var(--r);
			translate: 0 var(--drop);
			transition:
				translate 260ms var(--ml-ease),
				rotate 260ms var(--ml-ease);
		}

		.deal:first-child {
			margin-left: 0;
		}

		.deal.reigning {
			z-index: 2;
		}

		.deal:hover {
			z-index: 3;
			rotate: 0deg;
			translate: 0 calc(var(--drop) - 18px);
		}
	}

	/* The card: a mint frame with the site's two cut corners and a striped navy face */
	.mlcard {
		width: 14em;
		height: 19.5em;
		padding: 0.22em;
		background: var(--ml-mint);
		clip-path: polygon(0 0, calc(100% - 1.8em) 0, 100% 1.8em, 100% 100%, 1.8em 100%, 0 calc(100% - 1.8em));
	}

	.mlcard-in {
		display: flex;
		height: 100%;
		flex-direction: column;
		align-items: center;
		text-align: center;
		background: repeating-linear-gradient(90deg, #0c1528 0 1.75em, #0f1a31 1.75em 3.5em);
		clip-path: polygon(0 0, calc(100% - 1.7em) 0, 100% 1.7em, 100% 100%, 1.7em 100%, 0 calc(100% - 1.7em));
		color: #fff;
	}

	.mc-top {
		display: flex;
		align-self: stretch;
		align-items: center;
		justify-content: space-between;
		padding: 1em 2em 0 1em;
	}

	.mc-logo {
		width: 4.2em;
		height: auto;
	}

	.mc-season {
		font-size: 0.85em;
		font-weight: 800;
		color: var(--ml-mint);
	}

	.mc-badge {
		display: grid;
		width: 4.4em;
		height: 4.4em;
		place-items: center;
		margin-top: 1.6em;
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
		clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
	}

	.mc-badge .display {
		font-size: 1.9em;
	}

	.mc-name {
		margin-top: 0.7em;
		max-width: 100%;
		overflow: hidden;
		padding-inline: 0.5em;
		font-size: 2.05em;
		line-height: 1;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.mc-note {
		margin-top: 0.4em;
		font-size: 0.9em;
		font-weight: 700;
		color: rgba(255, 255, 255, 0.72);
	}

	.mc-foot {
		display: flex;
		align-self: stretch;
		align-items: center;
		justify-content: space-between;
		margin-top: auto;
		background: var(--ml-mint);
		padding: 0.55em 2.2em 0.55em 2.2em;
		font-size: 0.85em;
		font-weight: 800;
		color: var(--ml-mint-ink);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 2em 100%, 0 calc(100% - 2em));
	}

	/* The reigning champion: the same card in solid mint */
	.reigning .mlcard {
		background: #070c18;
	}

	.reigning .mlcard-in {
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.reigning .mc-logo {
		filter: brightness(0);
		opacity: 0.8;
	}

	.reigning .mc-season,
	.reigning .mc-note {
		color: var(--ml-mint-ink);
	}

	.reigning .mc-badge {
		background: #070c18;
		color: var(--ml-mint);
	}

	.reigning .mc-foot {
		background: #070c18;
		color: var(--ml-mint);
	}

	@media (prefers-reduced-motion: reduce) {
		.btn,
		.btn :global(svg),
		.deal {
			transition: none;
		}
	}
</style>
