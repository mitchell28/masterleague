<script lang="ts">
	/**
	 * The landing page's champions: the latest winners dealt out as the Hall of Fame's cards, the
	 * same cards as the app's. The reigning champion's card is the gold holo one and sits on top; each
	 * other card names the season and which title it was for that player.
	 */
	import { ArrowRight } from '@lucide/svelte';
	import { reveal } from '$lib/actions/reveal';
	import { championSeasons, seasonName, type Legend, type SeasonWinner } from '$lib/hall-of-fame';
	import HoloCard, { ordinal, titleCase } from '$lib/components/hall-of-fame/HoloCard.svelte';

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
	let cards = $derived(championSeasons(roll).slice(0, 6));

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
				<HoloCard
					label={c.season}
					badge={i === 0 ? 'crown' : c.nth}
					name={c.name}
					note={i === 0 ? 'Reigning champion' : `${ordinal(c.nth)} title`}
					reigning={i === 0}
					ariaLabel={`${titleCase(c.name)}, champion ${c.season}, ${i === 0 ? 'reigning champion' : `${ordinal(c.nth)} title`}`}
				/>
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

	@media (prefers-reduced-motion: reduce) {
		.btn,
		.btn :global(svg),
		.deal {
			transition: none;
		}
	}
</style>
