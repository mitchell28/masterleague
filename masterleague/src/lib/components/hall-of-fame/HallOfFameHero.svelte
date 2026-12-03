<script lang="ts">
	/**
	 * The Hall of Fame's hero: the title over the site's shader, then the last three champions on a
	 * podium with the newest on the top step.
	 */
	import { Crown } from '@lucide/svelte';
	import SiteShader from '$lib/components/SiteShader.svelte';
	import { seasonName, type SeasonWinner } from '$lib/hall-of-fame';

	let {
		recent,
		firstSeason
	}: {
		/** The latest three winners, newest first. */
		recent: SeasonWinner[];
		firstSeason: number;
	} = $props();

	const lede = $derived(
		`Every Master League champion since ${seasonName(firstSeason)}. One title a season, decided over 38 gameweeks of Premier League predictions.`
	);

	// Podium order: second, first, third
	let podium = $derived(
		[
			{ winner: recent[1], step: 2 },
			{ winner: recent[0], step: 1 },
			{ winner: recent[2], step: 3 }
		].filter((p) => p.winner)
	);
</script>

<section class="hero">
	<SiteShader />
	<div class="ml-frame inner">
		<h1 class="page-title rise">Hall of Fame</h1>
		<p class="page-lede rise" style="--rise-delay: 80ms">{lede}</p>

		<ol class="podium rise" style="--rise-delay: 160ms" aria-label="The last three champions">
			{#each podium as p (p.winner.year)}
				<li class="podium-place step-{p.step}" aria-current={p.step === 1 ? 'true' : undefined}>
					<div class="podium-who">
						{#if p.step === 1}
							<span class="podium-crown" aria-hidden="true"><Crown class="size-6" /></span>
						{/if}
						<span class="podium-name display">{p.winner.name}</span>
						<span class="podium-season tabular">{seasonName(p.winner.year)}</span>
					</div>
					<div class="podium-block">
						<span class="display">{p.step === 1 ? 'Champion' : seasonName(p.winner.year)}</span>
					</div>
				</li>
			{/each}
		</ol>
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

	.podium {
		margin-top: 64px;
		display: grid;
		width: 100%;
		max-width: 960px;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
		gap: 12px;
	}

	.podium-place {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.podium-who {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding-bottom: 18px;
	}

	.podium-crown {
		color: var(--ml-mint);
	}

	.podium-name {
		font-size: clamp(22px, 3.4vw, 44px);
	}

	.step-1 .podium-name {
		font-size: clamp(32px, 5.4vw, 72px);
		color: var(--ml-mint);
	}

	.podium-season {
		font-size: 14px;
		color: var(--ml-soft);
	}

	.podium-block {
		display: grid;
		width: 100%;
		place-items: start center;
		background: rgba(18, 26, 46, 0.85);
		padding-top: 20px;
		font-size: clamp(14px, 1.6vw, 20px);
		color: var(--ml-soft);
		clip-path: polygon(18px 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%, 0 18px);
	}

	.step-1 .podium-block {
		height: clamp(180px, 24vw, 280px);
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.step-2 .podium-block {
		height: clamp(130px, 17vw, 200px);
	}

	.step-3 .podium-block {
		height: clamp(96px, 12vw, 140px);
	}
</style>
