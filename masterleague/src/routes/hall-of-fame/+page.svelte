<script lang="ts">
	import '$lib/styles/app-look.css';
	import { page } from '$app/state';
	import { ArrowRight } from '@lucide/svelte';
	import HallOfFameHero from '$lib/components/hall-of-fame/HallOfFameHero.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { reveal } from '$lib/actions/reveal';
	import { endYearOf, legendsFrom, longestStreak, seasonName, withLatestWinner } from '$lib/hall-of-fame';

	// The static roll plus last season's winner from the database (the layout loads it off-season)
	let roll = $derived(
		withLatestWinner(page.data.previousSeasonPodium?.[0]?.name, endYearOf(page.data.previousSeason))
	);
	let champion = $derived(roll[0]);
	let legends = $derived(legendsFrom(roll));
	let firstSeason = $derived(roll[roll.length - 1].year);

	// Longest run of back-to-back titles
	let streak = $derived(longestStreak(roll));

	function titleCase(name: string) {
		return name.charAt(0) + name.slice(1).toLowerCase();
	}
</script>

<svelte:head>
	<title>Hall of Fame | Master League</title>
	<meta
		name="description"
		content="Every Master League champion since {seasonName(firstSeason)}, led by the reigning champion {titleCase(
			champion.name
		)}."
	/>
</svelte:head>

<div class="ml hof">
	<HallOfFameHero recent={roll.slice(0, 3)} {firstSeason} />

	<!-- Records -->
	<section class="band band-raised records-band" aria-label="Records">
		<dl class="ml-frame records">
			<div>
				<dt>Seasons</dt>
				<dd class="display tabular">{roll.length}</dd>
			</div>
			<div>
				<dt>Champions</dt>
				<dd class="display tabular">{legends.length}</dd>
			</div>
			<div>
				<dt>Most titles</dt>
				<dd class="display">{legends[0].name} <span class="tabular">{legends[0].wins}</span></dd>
			</div>
			<div>
				<dt>Longest run</dt>
				<dd class="display">{streak.name} <span class="tabular">{streak.length}</span></dd>
			</div>
		</dl>
	</section>

	<!-- All-time table -->
	<section class="band" aria-labelledby="table-title">
		<div class="ml-frame">
			<div class="table-head">
				<h2 id="table-title" class="section-title" use:reveal>All-time table</h2>
				<p class="section-lede" use:reveal={80}>
					{titleCase(legends[0].name)} leads with {legends[0].wins} titles. {titleCase(streak.name)}
					won {streak.length} in a row, from {seasonName(streak.from)} to {seasonName(streak.to)}.
				</p>
			</div>

			<div class="table-wrap glass" use:reveal={120}>
				<table>
					<thead>
						<tr>
							<th scope="col" class="rank">Rank</th>
							<th scope="col">Player</th>
							<th scope="col" class="num">Titles</th>
							<th scope="col" class="seasons-col">Seasons won</th>
						</tr>
					</thead>
					<tbody>
						{#each legends as legend (legend.name)}
							<tr class:current={legend.name === champion.name}>
								<td class="rank tabular display">{legend.rank}</td>
								<th scope="row" class="player display">{legend.name}</th>
								<td class="num tabular display">{legend.wins}</td>
								<td class="seasons-col">
									<ul class="years">
										{#each legend.years as year (year)}
											<li
												class="tag"
												class:tag-mint={year === champion.year}
												class:tag-none={year !== champion.year}
											>
												{seasonName(year)}
											</li>
										{/each}
									</ul>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</section>

	<!-- Season by season -->
	<section class="band band-raised" aria-labelledby="seasons-title">
		<div class="ml-frame">
			<div class="section-head centred">
				<h2 id="seasons-title" class="section-title" use:reveal>Season by season</h2>
				<p class="section-lede" use:reveal={80}>Newest first, all the way back to the beginning.</p>
			</div>
			<ol class="season-grid">
				{#each roll as winner, i (winner.year)}
					<li class="season" class:current={winner.year === champion.year} use:reveal={(i % 6) * 50}>
						<span class="season-year tabular">{seasonName(winner.year)}</span>
						<span class="season-name display">{winner.name}</span>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<!-- Call to action -->
	<section class="cta" aria-labelledby="cta-title">
		<div class="ml-frame cta-inner">
			<div>
				<h2 id="cta-title" class="cta-title" use:reveal>Who's next?</h2>
				<p class="cta-lede" use:reveal={80}>
					{titleCase(champion.name)} is the one to catch. Every exact score counts.
				</p>
			</div>
			<a href="/predictions" class="pill pill-dark" use:reveal={140}>
				Make your predictions
				<ArrowRight class="size-5" />
			</a>
		</div>
	</section>

	<SiteFooter />
</div>

<style>
	.hof {
		/* Cancel the layout's padding so the bands meet the header and the bottom of the page */
		margin-block: -80px;
	}

	@media (min-width: 640px) {
		.hof {
			margin-block: -104px;
		}
	}

	/* ---------- Records ---------- */

	.band.records-band {
		padding-block: 64px;
	}

	.records {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 40px 24px;
	}

	@media (min-width: 768px) {
		.records {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.records div {
		display: flex;
		flex-direction: column-reverse;
		gap: 6px;
	}

	.records dd {
		font-size: clamp(32px, 3.6vw, 52px);
		font-weight: 800;
		line-height: 1;
		color: var(--ml-mint);
	}

	.records dt {
		font-size: 16px;
		color: var(--ml-soft);
	}

	/* ---------- All-time table ---------- */

	.table-head {
		display: grid;
		gap: 20px 80px;
		align-items: end;
	}

	@media (min-width: 1024px) {
		.table-head {
			grid-template-columns: auto minmax(0, 1fr);
		}

		.table-head :global(.section-lede) {
			margin-top: 0;
			justify-self: end;
			text-align: right;
		}
	}

	.table-wrap {
		margin-top: 48px;
		overflow-x: auto;
		padding: clamp(8px, 2vw, 20px) clamp(8px, 2vw, 28px);
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 20px 12px;
		text-align: left;
		vertical-align: middle;
	}

	thead th {
		border-bottom: 1px solid var(--ml-divider);
		padding-block: 16px;
		font-size: 14px;
		font-weight: 600;
		color: var(--ml-soft);
	}

	tbody tr + tr {
		border-top: 1px solid var(--ml-divider);
	}

	.rank {
		width: 4em;
	}

	td.rank {
		font-size: 22px;
		color: var(--ml-faint);
	}

	.player {
		font-size: clamp(24px, 2.6vw, 34px);
		white-space: nowrap;
	}

	.num {
		text-align: right;
		padding-right: clamp(16px, 4vw, 56px);
	}

	td.num {
		font-size: clamp(28px, 3vw, 40px);
	}

	tbody tr:first-child td.num {
		color: var(--ml-mint);
	}

	tr.current {
		background: rgba(49, 255, 154, 0.08);
	}

	tr.current .player {
		color: var(--ml-mint);
	}

	.years {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	@media (max-width: 699px) {
		.seasons-col {
			display: none;
		}
	}

	/* ---------- Season by season ---------- */

	.season-grid {
		margin-top: 56px;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	@media (min-width: 640px) {
		.season-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	@media (min-width: 1024px) {
		.season-grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}

	.season {
		display: flex;
		flex-direction: column;
		gap: 6px;
		background: #080d19;
		padding: 20px;
		clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);
		transition: background-color 160ms ease;
	}

	.season:hover {
		background: #131c30;
	}

	.season-year {
		font-size: 14px;
		color: var(--ml-soft);
	}

	.season-name {
		font-size: 24px;
		font-weight: 800;
	}

	.season.current {
		background: var(--ml-mint);
		color: var(--ml-mint-ink);
	}

	.season.current .season-year {
		color: var(--ml-mint-ink);
	}
</style>
