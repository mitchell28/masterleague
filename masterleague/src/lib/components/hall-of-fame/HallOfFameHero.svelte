<script lang="ts">
	/**
	 * The Hall of Fame's hero: the title over the site's shader, then the reigning champion's gold
	 * card with the two seasons before it fanned behind, as in the app (ChampionHand.svelte).
	 */
	import SiteShader from '$lib/components/SiteShader.svelte';
	import ChampionHand from './ChampionHand.svelte';
	import { seasonName, type ChampionSeason, type Legend, type Streak } from '$lib/hall-of-fame';

	let {
		seasons,
		legends,
		streak,
		firstSeason
	}: {
		/** Every champion, newest first. */
		seasons: ChampionSeason[];
		legends: Legend[];
		streak: Streak;
		firstSeason: number;
	} = $props();

	const lede = $derived(
		`Every Master League champion since ${seasonName(firstSeason)}. One title a season, decided over 38 gameweeks of Premier League predictions.`
	);
</script>

<section class="hero">
	<SiteShader />
	<div class="ml-frame inner">
		<h1 class="page-title rise">Hall of Fame</h1>
		<p class="page-lede rise" style="--rise-delay: 80ms">{lede}</p>

		<div class="hand">
			<ChampionHand {seasons} {legends} {streak} />
		</div>
		<p class="hint rise" style="--rise-delay: 900ms">Click the gold card to turn it over</p>
	</div>
</section>

<style>
	.hero {
		position: relative;
		overflow: hidden;
		background: #080d19;
		padding-top: 80px;
	}

	@media (min-width: 640px) {
		.hero {
			padding-top: 104px;
		}
	}

	.inner {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 72px;
		padding-bottom: 56px;
		text-align: center;
	}

	.page-title {
		font-size: calc(clamp(56px, 8vw, 120px) * var(--ml-head, 1));
	}

	.page-lede {
		margin-top: 20px;
		max-width: 46ch;
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.55;
		color: var(--ml-soft);
	}

	.hand {
		width: 100%;
		margin-top: 40px;
	}

	.hint {
		font-size: 14px;
		font-weight: 600;
		color: var(--ml-faint);
	}

	@media (hover: none) {
		.hint {
			display: none;
		}
	}
</style>
